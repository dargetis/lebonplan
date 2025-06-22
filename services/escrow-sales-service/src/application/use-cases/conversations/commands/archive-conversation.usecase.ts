import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';

import { Conversation } from '../../../../domain/entities/conversation.entity';
import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { ArchiveConversationCommand } from './archive-conversation.command';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { CONVERSATION_REPOSITORY } from '../../../common/injection-tokens';

export interface ArchiveConversationResponse {
    conversationId: string;
    userId: string;
    isArchivedByUser: boolean;
    isArchivedByBoth: boolean;
    message: string;
}

@Injectable()
export class ArchiveConversationUseCase {
    constructor(
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: ArchiveConversationCommand, requestLogger?: LoggerService): Promise<Result<ArchiveConversationResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('ArchiveConversationUseCase', {
            conversationId: command.conversationId,
            userId: command.userId
        });

        try {
            // 1. Récupérer la conversation
            const conversation = await this.conversationRepository.findById(command.conversationId);

            if (!conversation) {
                logger.warn('Conversation not found for archiving', {
                    conversationId: command.conversationId,
                    userId: command.userId
                });
                return Result.failure('Conversation not found');
            }

            // 2. Vérifier que l'utilisateur est participant
            if (!conversation.isParticipant(command.userId)) {
                logger.warn('User not authorized to archive conversation', {
                    conversationId: command.conversationId,
                    userId: command.userId,
                    buyerId: conversation.buyerId,
                    sellerId: conversation.sellerId
                });
                return Result.failure('Not authorized to archive this conversation');
            }

            // 3. Archiver pour l'utilisateur
            const archivedConversation = conversation.archiveForUser(command.userId);

            // 4. Sauvegarder
            const savedConversation = await this.conversationRepository.save(archivedConversation);

            // 5. Publier événement Kafka
            await this.publishArchiveEvent(savedConversation, command.userId, logger);

            // 6. Préparer la réponse
            const isArchivedByUser = command.userId === savedConversation.buyerId 
                ? savedConversation.archivedByBuyer 
                : savedConversation.archivedBySeller;

            const response: ArchiveConversationResponse = {
                conversationId: savedConversation.id,
                userId: command.userId,
                isArchivedByUser,
                isArchivedByBoth: savedConversation.isArchivedByBoth,
                message: savedConversation.isArchivedByBoth 
                    ? 'Conversation archived by both participants'
                    : 'Conversation archived for you'
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ArchiveConversationUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ArchiveConversationUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in ArchiveConversationUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    conversationId: command.conversationId,
                    userId: command.userId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in ArchiveConversationUseCase', error as Error);
            return Result.failure('An unexpected error occurred while archiving conversation');
        }
    }

    private async publishArchiveEvent(
        conversation: Conversation,
        userId: string,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                conversationId: conversation.id,
                userId,
                archivedByBuyer: conversation.archivedByBuyer,
                archivedBySeller: conversation.archivedBySeller,
                isArchivedByBoth: conversation.isArchivedByBoth,
                timestamp: new Date().toISOString()
            };

            await this.kafkaProducer.sendConversationArchived(payload, logger.getCorrelationId());

            logger.info('Conversation archived event published to Kafka', {
                conversationId: conversation.id,
                userId,
                topic: 'escrow.conversation.archived'
            });
        } catch (error) {
            logger.error('Failed to publish conversation archived event', error as Error, {
                conversationId: conversation.id,
                userId
            });
        }
    }
}