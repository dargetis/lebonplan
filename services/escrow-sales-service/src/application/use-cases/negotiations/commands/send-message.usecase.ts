import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { Message } from '../../../../domain/entities/message.entity';
import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { SendMessageCommand } from './send-message.command';
import { MessageRepository } from '../../../ports/message.repository';
import { NegotiationRepository } from '../../../ports/negotiation.repository';

import { MESSAGE_REPOSITORY, NEGOTIATION_REPOSITORY } from '../../../common/injection-tokens';

export interface SendMessageResponse {
    messageId: string;
    negotiationId: string;
    senderId: string;
    message: string;
    type: string;
    createdAt: Date;
}

@Injectable()
export class SendMessageUseCase {
    constructor(
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: SendMessageCommand, requestLogger?: LoggerService): Promise<Result<SendMessageResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('SendMessageUseCase', {
            negotiationId: command.negotiationId,
            senderId: command.senderId,
            messageLength: command.message.length
        });

        try {
            // 1. Vérifier que la négociation existe et est active
            const negotiation = await this.negotiationRepository.findById(command.negotiationId);

            if (!negotiation) {
                logger.warn('Negotiation not found for message', {
                    negotiationId: command.negotiationId,
                    senderId: command.senderId
                });
                return Result.failure('Negotiation not found');
            }

            // 2. Vérifier que l'expéditeur est participant
            if (!negotiation.isParticipant(command.senderId)) {
                logger.warn('User not authorized to send message', {
                    negotiationId: command.negotiationId,
                    senderId: command.senderId
                });
                return Result.failure('Not authorized to send message in this negotiation');
            }

            // 3. Vérifier que la négociation peut recevoir des messages
            if (!negotiation.isActive) {
                logger.warn('Cannot send message to inactive negotiation', {
                    negotiationId: command.negotiationId,
                    status: negotiation.status,
                    senderId: command.senderId
                });
                return Result.failure('Cannot send message to inactive negotiation');
            }

            // 4. Créer le message
            const message = new Message(
                uuidv4(),
                command.negotiationId,
                command.senderId,
                command.message.trim()
            );

            // 5. Sauvegarder le message
            const savedMessage = await this.messageRepository.save(message);

            // 6. Mettre à jour le statut de négociation à ONGOING si c'était PENDING
            if (negotiation.status === 'PENDING') {
                const updatedNegotiation = negotiation.updateStatus('ONGOING');
                await this.negotiationRepository.save(updatedNegotiation);
            }

            // 7. Publier l'événement Kafka
            await this.publishMessageSentEvent(savedMessage, negotiation, logger);

            // 8. Préparer la réponse
            const response: SendMessageResponse = {
                messageId: savedMessage.id,
                negotiationId: savedMessage.negotiationId,
                senderId: savedMessage.senderId,
                message: savedMessage.message,
                type: savedMessage.type,
                createdAt: savedMessage.createdAt
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('SendMessageUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('SendMessageUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in SendMessageUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    negotiationId: command.negotiationId,
                    senderId: command.senderId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in SendMessageUseCase', error as Error);
            return Result.failure('An unexpected error occurred while sending message');
        }
    }

    private async publishMessageSentEvent(
        message: Message,
        negotiation: any,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                messageId: message.id,
                negotiationId: message.negotiationId,
                senderId: message.senderId,
                receiverId: negotiation.getOtherParticipant(message.senderId),
                messageContent: message.message,
                messageType: message.type
            };

            await this.kafkaProducer.sendNegotiationMessageSent(payload, logger.getCorrelationId());

            logger.info('Message sent event published to Kafka', {
                messageId: message.id,
                negotiationId: message.negotiationId
            });
        } catch (error) {
            logger.error('Failed to publish message sent event', error as Error, {
                messageId: message.id,
                negotiationId: message.negotiationId
            });
        }
    }
}