import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { NegotiationCoupon } from '../../../../domain/entities/negotiation-coupon.entity';
import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { CreateNegotiationCouponCommand } from './create-negotiation-coupon.command';
import { CouponRepository } from '../../../ports/coupon.repository';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { AnnounceService } from '../../../ports/announce.service';

// Import tokens
import {
    COUPON_REPOSITORY,
    NEGOTIATION_REPOSITORY,
    CONVERSATION_REPOSITORY,
    ANNOUNCE_SERVICE
} from '../../../common/injection-tokens';

export interface CreateNegotiationCouponResponse {
    couponId: string;
    code: string;
    negotiationId: string;
    finalPrice: number;
    finalPriceInFCFA: number;
    discountAmount: number;
    discountAmountInFCFA: number;
    discountPercentage: number;
    expiresAt: Date;
    message: string;
}

@Injectable()
export class CreateNegotiationCouponUseCase {
    constructor(
        @Inject(COUPON_REPOSITORY) private readonly couponRepository: CouponRepository,
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: CreateNegotiationCouponCommand, requestLogger?: LoggerService): Promise<Result<CreateNegotiationCouponResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('CreateNegotiationCouponUseCase', {
            negotiationId: command.negotiationId,
            sellerId: command.sellerId,
            finalPrice: command.finalPrice,
            finalPriceInFCFA: command.finalPrice / 100
        });

        try {
            // 1. Validation de la négociation
            const negotiation = await this.negotiationRepository.findById(command.negotiationId);
            if (!negotiation) {
                logger.warn('Negotiation not found during coupon creation', {
                    negotiationId: command.negotiationId,
                    sellerId: command.sellerId
                });
                return Result.failure('Negotiation not found');
            }

            // 2. Récupérer la conversation pour accéder aux participants
            const conversation = await this.conversationRepository.findById(negotiation.conversationId);
            if (!conversation) {
                logger.warn('Conversation not found for negotiation', {
                    negotiationId: command.negotiationId,
                    conversationId: negotiation.conversationId
                });
                return Result.failure('Conversation not found');
            }

            // 3. Vérification que le seller est bien le vendeur de la conversation
            if (conversation.sellerId !== command.sellerId) {
                logger.warn('Seller not authorized to create coupon for this negotiation', {
                    negotiationId: command.negotiationId,
                    sellerId: command.sellerId,
                    conversationSellerId: conversation.sellerId
                });
                return Result.failure('Not authorized to create coupon for this negotiation');
            }

            // 4. Vérification que la négociation est active
            if (!negotiation.isActive) {
                logger.warn('Cannot create coupon for inactive negotiation', {
                    negotiationId: command.negotiationId,
                    status: negotiation.status
                });
                return Result.failure('Cannot create coupon for inactive negotiation');
            }

            // 5. Récupérer les informations de l'annonce pour le prix original
            const announceInfo = await this.announceService.getAnnounceById(negotiation.announceId);
            if (!announceInfo) {
                logger.warn('Announce not found during coupon creation', {
                    announceId: negotiation.announceId,
                    negotiationId: command.negotiationId
                });
                return Result.failure('Announce not found');
            }

            // 6. Validation que le prix final n'est pas supérieur au prix original
            if (command.finalPrice > announceInfo.price) {
                logger.warn('Final price cannot be greater than original price', {
                    finalPrice: command.finalPrice,
                    originalPrice: announceInfo.price,
                    negotiationId: command.negotiationId
                });
                return Result.failure('Final price cannot be greater than original price');
            }

            // 7. Le repository s'occupe automatiquement de remplacer l'ancien coupon

            // 8. Créer le nouveau coupon
            const discountAmount = announceInfo.price - command.finalPrice;
            const coupon = NegotiationCoupon.create(
                command.negotiationId,
                command.finalPrice,
                NegotiationCoupon.getDefaultExpiration(),
                command.sellerId,
                announceInfo.price,
                uuidv4()
            );

            // 9. Sauvegarder le coupon (remplace automatiquement l'ancien)
            const savedCoupon = await this.couponRepository.save(coupon);

            // 10. Publier l'événement Kafka
            await this.publishCouponCreatedEvent(savedCoupon, conversation, negotiation, announceInfo, logger);

            // 11. Préparer la réponse
            const response: CreateNegotiationCouponResponse = {
                couponId: savedCoupon.id,
                code: savedCoupon.code,
                negotiationId: savedCoupon.negotiationId,
                finalPrice: savedCoupon.finalPrice,
                finalPriceInFCFA: savedCoupon.finalPriceInFCFA,
                discountAmount: savedCoupon.discountAmount,
                discountAmountInFCFA: savedCoupon.discountAmountInFCFA,
                discountPercentage: savedCoupon.discountPercentage,
                expiresAt: savedCoupon.expiresAt,
                message: `Coupon created successfully. ${savedCoupon.discountPercentage}% discount - Code: ${savedCoupon.code}`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('CreateNegotiationCouponUseCase', true, duration, {
                couponId: savedCoupon.id,
                code: savedCoupon.code,
                discountPercentage: savedCoupon.discountPercentage
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('CreateNegotiationCouponUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in CreateNegotiationCouponUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    negotiationId: command.negotiationId,
                    sellerId: command.sellerId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in CreateNegotiationCouponUseCase', error as Error);
            return Result.failure('An unexpected error occurred while creating negotiation coupon');
        }
    }

    private async publishCouponCreatedEvent(
        coupon: NegotiationCoupon,
        conversation: any,
        negotiation: any,
        announceInfo: any,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                couponId: coupon.id,
                code: coupon.code,
                negotiationId: coupon.negotiationId,
                sellerId: conversation.sellerId,
                buyerId: conversation.buyerId,
                announceId: negotiation.announceId,
                announceTitle: announceInfo.title,
                originalPrice: coupon.originalPrice,
                finalPrice: coupon.finalPrice,
                discountAmount: coupon.discountAmount,
                discountPercentage: coupon.discountPercentage,
                expiresAt: coupon.expiresAt
            };

            // Passer le correlation ID du logger au producer
            await this.kafkaProducer.sendCouponGenerated(payload, logger.getCorrelationId());

            logger.info('Negotiation coupon created event published to Kafka', {
                couponId: coupon.id,
                negotiationId: coupon.negotiationId,
                topic: 'escrow.coupon.generated'
            });
        } catch (error) {
            // Ne pas faire échouer le use case si l'événement Kafka échoue
            logger.error('Failed to publish coupon created event', error as Error, {
                couponId: coupon.id,
                negotiationId: coupon.negotiationId
            });
        }
    }
}