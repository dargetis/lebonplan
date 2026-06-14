import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { Message } from '../../../../domain/entities/message.entity';
import { MessageNegotiation } from '../../../../domain/entities/message-negotiation.entity';
import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { SendConversationMessageCommand } from './send-conversation-message.command';
import { MessageRepository } from '../../../ports/message.repository';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { MessageNegotiationRepository } from '../../../ports/message-negotiation.repository';
import { AnnounceService } from '../../../ports/announce.service';

import { 
    ANNOUNCE_SERVICE,
    MESSAGE_REPOSITORY, 
    CONVERSATION_REPOSITORY,
    NEGOTIATION_REPOSITORY,
    MESSAGE_NEGOTIATION_REPOSITORY 
} from '../../../common/injection-tokens';

export interface SendConversationMessageResponse {
    messageId: string;
    conversationId: string;
    senderId: string;
    message: string;
    type: string;
    createdAt: Date;
    negotiationId?: string; // Si lié à une négociation
}

@Injectable()
export class SendConversationMessageUseCase {
    constructor(
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        @Inject(MESSAGE_NEGOTIATION_REPOSITORY) private readonly messageNegotiationRepository: MessageNegotiationRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: SendConversationMessageCommand, requestLogger?: LoggerService): Promise<Result<SendConversationMessageResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('SendConversationMessageUseCase', {
            conversationId: command.conversationId,
            senderId: command.senderId,
            messageLength: command.message.length,
            hasNegotiationId: !!command.negotiationId
        });

        try {
            // 1. Vérifier que la conversation existe
            const conversation = await this.conversationRepository.findById(command.conversationId);
            if (!conversation) {
                logger.warn('Conversation not found', {
                    conversationId: command.conversationId,
                    senderId: command.senderId
                });
                return Result.failure('Conversation not found');
            }

            // 2. Vérifier que l'expéditeur est participant
            if (conversation.buyerId !== command.senderId && conversation.sellerId !== command.senderId) {
                logger.warn('User not authorized to send message in this conversation', {
                    conversationId: command.conversationId,
                    senderId: command.senderId,
                    buyerId: conversation.buyerId,
                    sellerId: conversation.sellerId
                });
                return Result.failure('Not authorized to send message in this conversation');
            }

            // 3. Vérifier que la conversation est active pour cet utilisateur
            if (!conversation.isActiveForUser(command.senderId)) {
                logger.warn('Cannot send message to archived conversation', {
                    conversationId: command.conversationId,
                    senderId: command.senderId
                });
                return Result.failure('Cannot send message to archived conversation');
            }

            // 4. Si une négociation est fournie, vérifier qu'elle existe et appartient à la conversation
            if (command.negotiationId) {
                const negotiation = await this.negotiationRepository.findById(command.negotiationId);

                if (!negotiation) {
                    logger.warn('Negotiation not found for message association', {
                        negotiationId: command.negotiationId,
                        conversationId: command.conversationId,
                        senderId: command.senderId
                    });
                    return Result.failure('Negotiation not found');
                }

                if (negotiation.conversationId !== command.conversationId) {
                    logger.warn('Negotiation does not belong to conversation', {
                        negotiationId: command.negotiationId,
                        negotiationConversationId: negotiation.conversationId,
                        conversationId: command.conversationId,
                        senderId: command.senderId
                    });
                    return Result.failure('Negotiation does not belong to this conversation');
                }
            }

            // 5. Créer le message
            const message = Message.createUserMessage(
                command.conversationId,
                command.senderId,
                command.message.trim(),
                uuidv4()
            );

            // 6. Sauvegarder le message
            const savedMessage = await this.messageRepository.save(message);

            // 7. Si lié à une négociation, créer l'association
            if (command.negotiationId) {
                const messageNegotiation = new MessageNegotiation(
                    uuidv4(),
                    savedMessage.id,
                    command.negotiationId
                );
                await this.messageNegotiationRepository.save(messageNegotiation);
            }

            // 8. Publier l'événement Kafka
            await this.publishMessageSentEvent(savedMessage, conversation, command.negotiationId, logger);

            // 9. Préparer la réponse
            const response: SendConversationMessageResponse = {
                messageId: savedMessage.id,
                conversationId: command.conversationId,
                senderId: savedMessage.senderId,
                message: savedMessage.content,
                type: savedMessage.type,
                createdAt: savedMessage.createdAt,
                negotiationId: command.negotiationId
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('SendConversationMessageUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('SendConversationMessageUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in SendConversationMessageUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    conversationId: command.conversationId,
                    senderId: command.senderId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in SendConversationMessageUseCase', error as Error);
            return Result.failure('An unexpected error occurred while sending message');
        }
    }

    private async publishMessageSentEvent(
        message: Message,
        conversation: any,
        negotiationId: string | undefined,
        logger: LoggerService
    ): Promise<void> {
        try {
            const receiverId = conversation.buyerId === message.senderId 
                ? conversation.sellerId 
                : conversation.buyerId;
            const negotiations = negotiationId
                ? [await this.negotiationRepository.findById(negotiationId)].filter(Boolean)
                : await this.negotiationRepository.findByConversationId(message.conversationId);
            const primaryNegotiation = negotiations[0];
            const announce = primaryNegotiation
                ? await this.announceService.getAnnounceById(primaryNegotiation.announceId)
                : null;

            const payload = {
                messageId: message.id,
                conversationId: message.conversationId,
                negotiationId: negotiationId,
                senderId: message.senderId,
                receiverId: receiverId,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                announcementTitle: announce?.title ?? null,
                messageContent: message.content,
                messageType: message.type
            };

            await this.kafkaProducer.sendConversationMessageSent(payload, logger.getCorrelationId());

            logger.info('Conversation message sent event published to Kafka', {
                messageId: message.id,
                conversationId: message.conversationId
            });
        } catch (error) {
            logger.error('Failed to publish conversation message sent event', error as Error, {
                messageId: message.id,
                conversationId: message.conversationId
            });
        }
    }
}
