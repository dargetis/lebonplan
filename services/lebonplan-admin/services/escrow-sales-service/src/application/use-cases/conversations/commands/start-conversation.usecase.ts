import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { Conversation } from '../../../../domain/entities/conversation.entity';
import { Message } from '../../../../domain/entities/message.entity';
import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { StartConversationCommand } from './start-conversation.command';

import { ConversationRepository } from '../../../ports/conversation.repository';
import { MessageRepository } from '../../../ports/message.repository';

// Import tokens
import { CONVERSATION_REPOSITORY, MESSAGE_REPOSITORY } from '../../../common/injection-tokens';

export interface StartConversationResponse {
    conversationId: string;
    buyerId: string;
    sellerId: string;
    isExisting: boolean;
    initialMessageId?: string;
    message: string;
}

@Injectable()
export class StartConversationUseCase {
    constructor(
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: StartConversationCommand, requestLogger?: LoggerService): Promise<Result<StartConversationResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('StartConversationUseCase', {
            buyerId: command.buyerId,
            sellerId: command.sellerId,
            hasInitialMessage: !!command.initialMessage
        });

        try {
            // 1. Validate business rules first
            if (command.buyerId === command.sellerId) {
                logger.warn('Attempt to create conversation with same user', {
                    buyerId: command.buyerId,
                    sellerId: command.sellerId
                });
                return Result.failure('Buyer and seller cannot be the same person');
            }

            // 2. Vérifier si une conversation existe déjà
            let conversation = await this.conversationRepository.findByParticipants(
                command.buyerId,
                command.sellerId
            );

            let isExisting = true;
            
            // 3. Créer nouvelle conversation si nécessaire
            if (!conversation) {
                conversation = Conversation.create(command.buyerId, command.sellerId, uuidv4());
                conversation = await this.conversationRepository.save(conversation);
                isExisting = false;

                logger.info('New conversation created', {
                    conversationId: conversation.id,
                    buyerId: command.buyerId,
                    sellerId: command.sellerId
                });
            } else {
                // Si la conversation existante est archivée par l'utilisateur actuel, la désarchiver
                if (!conversation.isActiveForUser(command.buyerId)) {
                    logger.info('Conversation was archived by user, restoring it', {
                        conversationId: conversation.id,
                        buyerId: command.buyerId,
                        sellerId: command.sellerId,
                        wasArchivedByBuyer: conversation.archivedByBuyer,
                        wasArchivedBySeller: conversation.archivedBySeller
                    });

                    conversation = conversation.restoreForUser(command.buyerId);
                    conversation = await this.conversationRepository.save(conversation);

                    logger.info('Conversation restored for user', {
                        conversationId: conversation.id,
                        buyerId: command.buyerId,
                        nowArchivedByBuyer: conversation.archivedByBuyer,
                        nowArchivedBySeller: conversation.archivedBySeller
                    });
                }

                logger.info('Using existing conversation', {
                    conversationId: conversation.id,
                    buyerId: command.buyerId,
                    sellerId: command.sellerId
                });
            }

            // 4. Créer message initial si fourni
            let initialMessageId: string | undefined;
            if (command.initialMessage) {
                const initialMessage = Message.createUserMessage(
                    conversation.id,
                    command.buyerId,
                    command.initialMessage,
                    uuidv4()
                );

                const savedMessage = await this.messageRepository.save(initialMessage);
                initialMessageId = savedMessage.id;

                logger.info('Initial message created', {
                    conversationId: conversation.id,
                    messageId: savedMessage.id,
                    senderId: command.buyerId
                });
            }

            // 5. Publier événement Kafka
            await this.publishConversationEvent(conversation, isExisting, logger);

            // 6. Préparer la réponse
            const response: StartConversationResponse = {
                conversationId: conversation.id,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                isExisting,
                initialMessageId,
                message: isExisting 
                    ? 'Using existing conversation' 
                    : 'New conversation started successfully'
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('StartConversationUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('StartConversationUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in StartConversationUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    buyerId: command.buyerId,
                    sellerId: command.sellerId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in StartConversationUseCase', error as Error);
            return Result.failure('An unexpected error occurred while starting conversation');
        }
    }

    private async publishConversationEvent(
        conversation: Conversation,
        isExisting: boolean,
        logger: LoggerService
    ): Promise<void> {
        try {
            const eventType = isExisting ? 'accessed' : 'started';
            const payload = {
                conversationId: conversation.id,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                eventType,
                timestamp: new Date().toISOString()
            };

            await this.kafkaProducer.sendConversationStarted(payload, logger.getCorrelationId());

            logger.info(`Conversation ${eventType} event published to Kafka`, {
                conversationId: conversation.id,
                topic: `escrow.conversation.${eventType}`
            });
        } catch (error) {
            logger.error(`Failed to publish conversation ${isExisting ? 'accessed' : 'started'} event`, error as Error, {
                conversationId: conversation.id
            });
        }
    }
}