import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { Negotiation } from '../../../../domain/entities/negotiation.entity';
import { Conversation } from '../../../../domain/entities/conversation.entity';
import { Message } from '../../../../domain/entities/message.entity';
import { DomainError, SelfPurchaseError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { StartNegotiationCommand } from './start-negotiation.command';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { MessageRepository } from '../../../ports/message.repository';
import { AnnounceService } from '../../../ports/announce.service';

// Import tokens
import { NEGOTIATION_REPOSITORY, CONVERSATION_REPOSITORY, MESSAGE_REPOSITORY, ANNOUNCE_SERVICE } from '../../../common/injection-tokens';

export interface StartNegotiationResponse {
    negotiationId: string;
    conversationId: string;
    buyerId: string;
    sellerId: string;
    announceId: string;
    proposedPrice: number;
    proposedPriceInFCFA: number;
    status: string;
    systemMessageId: string;
    message: string;
}

@Injectable()
export class StartNegotiationUseCase {
    constructor(
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: StartNegotiationCommand, requestLogger?: LoggerService): Promise<Result<StartNegotiationResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('StartNegotiationUseCase', {
            buyerId: command.buyerId,
            announceId: command.announceId,
            proposedPrice: command.proposedPrice
        });

        try {
            // 1. Validation de l'annonce
            const announceInfo = await this.announceService.getAnnounceById(command.announceId);
            if (!announceInfo) {
                logger.warn('Announce not found during negotiation start', {
                    announceId: command.announceId,
                    buyerId: command.buyerId
                });
                return Result.failure('Announce not found');
            }

            if (!announceInfo.isAvailable) {
                logger.warn('Announce not available for negotiation', {
                    announceId: command.announceId,
                    buyerId: command.buyerId
                });
                return Result.failure('Announce is not available');
            }

            // Vérifier la quantité disponible (négociation implique au moins 1 unité)
            if (announceInfo.stockQuantity <= 0) {
                logger.warn('No stock available for negotiation', {
                    announceId: command.announceId,
                    buyerId: command.buyerId,
                    availableStock: announceInfo.stockQuantity
                });
                return Result.failure('No stock available for negotiation');
            }

            // 2. Règle métier : Pas d'auto-négociation
            if (announceInfo.sellerId === command.buyerId) {
                logger.warn('Self-negotiation attempt detected', {
                    announceId: command.announceId,
                    buyerId: command.buyerId,
                    sellerId: announceInfo.sellerId
                });
                throw new SelfPurchaseError();
            }

            // 3. Créer/récupérer la conversation
            let conversation = await this.conversationRepository.findByParticipants(
                command.buyerId,
                announceInfo.sellerId
            );

            if (!conversation) {
                conversation = Conversation.create(command.buyerId, announceInfo.sellerId, uuidv4());
                conversation = await this.conversationRepository.save(conversation);

                logger.info('New conversation created for negotiation', {
                    conversationId: conversation.id,
                    buyerId: command.buyerId,
                    sellerId: announceInfo.sellerId
                });
            }

            // 4. Vérifier qu'il n'y a pas déjà une négociation active pour cette annonce
            const existingNegotiation = await this.negotiationRepository.findByAnnounceAndBuyer(
                command.announceId,
                command.buyerId
            );

            if (existingNegotiation && existingNegotiation.isActive) {
                logger.warn('Active negotiation already exists', {
                    existingNegotiationId: existingNegotiation.id,
                    buyerId: command.buyerId,
                    announceId: command.announceId
                });
                return Result.failure('Active negotiation already exists for this announce');
            }

            // 5. Créer la négociation
            const negotiation = Negotiation.create(
                conversation.id,
                command.announceId,
                command.proposedPrice,
                uuidv4()
            );

            // 6. Sauvegarder la négociation
            const savedNegotiation = await this.negotiationRepository.save(negotiation);

            // 7. Créer message système de début de négociation
            const systemMessage = Message.createSystemMessage(
                conversation.id,
                `🤝 Négociation démarrée pour l'annonce (${command.proposedPrice / 100} FCFA proposé)`,
                uuidv4()
            );

            const savedSystemMessage = await this.messageRepository.save(systemMessage);

            // 8. Publier l'événement Kafka
            await this.publishNegotiationStartedEvent(savedNegotiation, conversation, announceInfo, logger);

            // 9. Préparer la réponse
            const response: StartNegotiationResponse = {
                negotiationId: savedNegotiation.id,
                conversationId: conversation.id,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                announceId: savedNegotiation.announceId,
                proposedPrice: savedNegotiation.proposedPrice,
                proposedPriceInFCFA: savedNegotiation.proposedPriceInFCFA,
                status: savedNegotiation.status,
                systemMessageId: savedSystemMessage.id,
                message: 'Negotiation started successfully'
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('StartNegotiationUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('StartNegotiationUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in StartNegotiationUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    buyerId: command.buyerId,
                    announceId: command.announceId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in StartNegotiationUseCase', error as Error);
            return Result.failure('An unexpected error occurred while starting negotiation');
        }
    }

    private async publishNegotiationStartedEvent(
        negotiation: Negotiation,
        conversation: Conversation,
        announceInfo: any,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                negotiationId: negotiation.id,
                conversationId: negotiation.conversationId,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                announceId: negotiation.announceId,
                proposedPrice: negotiation.proposedPrice,
                proposedPriceInFCFA: negotiation.proposedPriceInFCFA,
                announceTitle: announceInfo.title,
                announceOriginalPrice: announceInfo.price
            };

            await this.kafkaProducer.sendNegotiationStarted(payload, logger.getCorrelationId());

            logger.info('Negotiation started event published to Kafka', {
                negotiationId: negotiation.id,
                conversationId: conversation.id,
                topic: 'escrow.negotiation.started'
            });
        } catch (error) {
            logger.error('Failed to publish negotiation started event', error as Error, {
                negotiationId: negotiation.id,
                conversationId: conversation.id
            });
        }
    }
}