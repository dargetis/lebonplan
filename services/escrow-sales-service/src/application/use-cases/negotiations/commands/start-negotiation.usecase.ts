import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { Negotiation } from '../../../../domain/entities/negotiation.entity';
import { DomainError, SelfPurchaseError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { StartNegotiationCommand } from './start-negotiation.command';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { AnnounceService } from '../../../ports/announce.service';

// Import tokens
import { NEGOTIATION_REPOSITORY, ANNOUNCE_SERVICE } from '../../../common/injection-tokens';

export interface StartNegotiationResponse {
    negotiationId: string;
    buyerId: string;
    sellerId: string;
    announceId: string;
    proposedPrice: number;
    proposedPriceInFCFA: number;
    status: string;
    message: string;
}

@Injectable()
export class StartNegotiationUseCase {
    constructor(
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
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

            // 2. Règle métier : Pas d'auto-négociation
            if (announceInfo.sellerId === command.buyerId) {
                logger.warn('Self-negotiation attempt detected', {
                    announceId: command.announceId,
                    buyerId: command.buyerId,
                    sellerId: announceInfo.sellerId
                });
                throw new SelfPurchaseError();
            }

            // 3. Vérifier qu'il n'y a pas déjà une négociation active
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
                return Result.failure('You already have an active negotiation for this announce');
            }

            // 4. Créer la négociation
            const negotiation = new Negotiation(
                uuidv4(),
                command.buyerId,
                announceInfo.sellerId,
                command.announceId,
                command.proposedPrice
            );

            // 5. Sauvegarder
            const savedNegotiation = await this.negotiationRepository.save(negotiation);

            // 6. Publier l'événement Kafka
            await this.publishNegotiationStartedEvent(savedNegotiation, announceInfo, logger);

            // 7. Préparer la réponse
            const response: StartNegotiationResponse = {
                negotiationId: savedNegotiation.id,
                buyerId: savedNegotiation.buyerId,
                sellerId: savedNegotiation.sellerId,
                announceId: savedNegotiation.announceId,
                proposedPrice: savedNegotiation.proposedPrice,
                proposedPriceInFCFA: savedNegotiation.proposedPriceInFCFA,
                status: savedNegotiation.status,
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
        announceInfo: any,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                negotiationId: negotiation.id,
                buyerId: negotiation.buyerId,
                sellerId: negotiation.sellerId,
                announceId: negotiation.announceId,
                proposedPrice: negotiation.proposedPrice,
                proposedPriceInFCFA: negotiation.proposedPriceInFCFA,
                announceTitle: announceInfo.title,
                announceOriginalPrice: announceInfo.price
            };

            await this.kafkaProducer.sendNegotiationStarted(payload, logger.getCorrelationId());

            logger.info('Negotiation started event published to Kafka', {
                negotiationId: negotiation.id,
                topic: 'escrow.negotiation.started'
            });
        } catch (error) {
            logger.error('Failed to publish negotiation started event', error as Error, {
                negotiationId: negotiation.id
            });
        }
    }
}