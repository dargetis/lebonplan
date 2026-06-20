import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { NegotiationCoupon } from '../../../../domain/entities/negotiation-coupon.entity';
import { Message } from '../../../../domain/entities/message.entity';
import { MessageCoupon } from '../../../../domain/entities/message-coupon.entity';
import { MessageNegotiation } from '../../../../domain/entities/message-negotiation.entity';
import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { UpdateNegotiationCouponCommand } from './update-negotiation-coupon.command';

import { CouponRepository } from '../../../ports/coupon.repository';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { ConversationRepository } from '../../../ports/conversation.repository';
import { MessageRepository } from '../../../ports/message.repository';
import { MessageCouponRepository } from '../../../ports/message-coupon.repository';
import { MessageNegotiationRepository } from '../../../ports/message-negotiation.repository';
import { AnnounceService } from '../../../ports/announce.service';

// Import tokens
import { COUPON_REPOSITORY, NEGOTIATION_REPOSITORY, CONVERSATION_REPOSITORY, MESSAGE_REPOSITORY, MESSAGE_COUPON_REPOSITORY, MESSAGE_NEGOTIATION_REPOSITORY, ANNOUNCE_SERVICE } from '../../../common/injection-tokens';

export interface UpdateNegotiationCouponResponse {
    couponId: string;
    negotiationId: string;
    conversationId: string;
    code: string;
    finalPrice: number;
    finalPriceInFCFA: number;
    expiresAt: Date;
    version: number;
    updateMessageId: string;
    updatedAt: Date;
    message: string;
}

@Injectable()
export class UpdateNegotiationCouponUseCase {
    constructor(
        @Inject(COUPON_REPOSITORY) private readonly couponRepository: CouponRepository,
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        @Inject(MESSAGE_COUPON_REPOSITORY) private readonly messageCouponRepository: MessageCouponRepository,
        @Inject(MESSAGE_NEGOTIATION_REPOSITORY) private readonly messageNegotiationRepository: MessageNegotiationRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: UpdateNegotiationCouponCommand, requestLogger?: LoggerService): Promise<Result<UpdateNegotiationCouponResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('UpdateNegotiationCouponUseCase', {
            couponId: command.couponId,
            sellerId: command.sellerId,
            finalPrice: command.finalPrice,
            hasReason: !!command.reason
        });

        try {
            // 1. Récupérer le coupon existant
            const existingCoupon = await this.couponRepository.findDomainById(command.couponId);

            if (!existingCoupon) {
                logger.warn('Negotiation coupon not found', {
                    couponId: command.couponId,
                    sellerId: command.sellerId
                });
                return Result.failure('Coupon not found');
            }

            // 2. Récupérer la négociation pour vérifier les permissions
            const negotiation = await this.negotiationRepository.findById(existingCoupon.negotiationId);

            if (!negotiation) {
                logger.warn('Negotiation not found for coupon', {
                    couponId: command.couponId,
                    negotiationId: existingCoupon.negotiationId
                });
                return Result.failure('Associated negotiation not found');
            }

            // 3. Récupérer la conversation pour vérifier les permissions
            const conversation = await this.conversationRepository.findById(negotiation.conversationId);

            if (!conversation) {
                logger.warn('Conversation not found for negotiation', {
                    couponId: command.couponId,
                    negotiationId: negotiation.id,
                    conversationId: negotiation.conversationId
                });
                return Result.failure('Associated conversation not found');
            }

            // 4. Vérifier que le vendeur est autorisé
            if (conversation.sellerId !== command.sellerId) {
                logger.warn('Seller not authorized to update this coupon', {
                    couponId: command.couponId,
                    sellerId: command.sellerId,
                    conversationSellerId: conversation.sellerId
                });
                return Result.failure('Not authorized to update this coupon');
            }

            // 5. Vérifier que le coupon peut être mis à jour
            if (existingCoupon.isUsed) {
                logger.warn('Cannot update used coupon', {
                    couponId: command.couponId,
                    sellerId: command.sellerId
                });
                return Result.failure('Cannot update used coupon');
            }

            // 6. Préparer les nouvelles valeurs
            const newFinalPrice = command.finalPrice ?? existingCoupon.finalPrice;
            const newExpiresAt = command.expiresAt ?? existingCoupon.expiresAt;

            // 6.1 Valider que le nouveau prix ne dépasse pas le prix original de l'annonce
            if (command.finalPrice !== undefined) {
                const announceInfo = await this.announceService.getAnnounceById(negotiation.announceId);

                if (!announceInfo) {
                    logger.warn('Announce not found for price validation', {
                        couponId: command.couponId,
                        announceId: negotiation.announceId
                    });
                    return Result.failure('Associated announce not found');
                }

                if (newFinalPrice > announceInfo.price) {
                    logger.warn('Cannot update coupon with price higher than announce price', {
                        couponId: command.couponId,
                        newPrice: newFinalPrice,
                        announcePrice: announceInfo.price,
                        announceId: negotiation.announceId
                    });
                    return Result.failure('Coupon price cannot exceed the original announce price');
                }
            }

            // 7. Créer message système avant de mettre à jour le coupon
            const updateMessage = Message.createSystemMessage(
                negotiation.conversationId,
                this.buildUpdateMessage(existingCoupon, newFinalPrice, command.reason),
                uuidv4()
            );

            const savedUpdateMessage = await this.messageRepository.save(updateMessage);

            // 8. Mettre à jour le coupon
            const updatedCoupon = existingCoupon.updateCoupon(
                newFinalPrice,
                newExpiresAt,
                command.sellerId,
                command.reason
            );

            const savedCoupon = await this.couponRepository.save(updatedCoupon);

            // 9. Créer association MessageCoupon
            const messageCoupon = MessageCoupon.create(
                savedUpdateMessage.id,
                savedCoupon.id,
                savedCoupon.version,
                uuidv4()
            );

            await this.messageCouponRepository.save(messageCoupon);
            await this.messageNegotiationRepository.save(
                MessageNegotiation.create(savedUpdateMessage.id, negotiation.id, uuidv4())
            );

            // 10. Publier événement Kafka
            const announceInfo = await this.announceService.getAnnounceById(negotiation.announceId);
            await this.publishCouponUpdatedEvent(savedCoupon, negotiation, conversation, announceInfo, existingCoupon, logger);

            // 11. Préparer la réponse
            const response: UpdateNegotiationCouponResponse = {
                couponId: savedCoupon.id,
                negotiationId: negotiation.id,
                conversationId: negotiation.conversationId,
                code: savedCoupon.code,
                finalPrice: savedCoupon.finalPrice,
                finalPriceInFCFA: savedCoupon.finalPriceInFCFA,
                expiresAt: savedCoupon.expiresAt,
                version: savedCoupon.version,
                updateMessageId: savedUpdateMessage.id,
                updatedAt: savedCoupon.updatedAt,
                message: 'Coupon updated successfully'
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('UpdateNegotiationCouponUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('UpdateNegotiationCouponUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in UpdateNegotiationCouponUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    couponId: command.couponId,
                    sellerId: command.sellerId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in UpdateNegotiationCouponUseCase', error as Error);
            return Result.failure('An unexpected error occurred while updating coupon');
        }
    }

    private buildUpdateMessage(
        originalCoupon: NegotiationCoupon,
        newFinalPrice: number,
        reason?: string
    ): string {
        const newPriceInFCFA = newFinalPrice / 100;
        const oldPriceInFCFA = originalCoupon.finalPriceInFCFA;

        let message = `🎫 Coupon mis à jour: ${originalCoupon.code}`;

        if (newFinalPrice !== originalCoupon.finalPrice) {
            message += ` (${oldPriceInFCFA} FCFA → ${newPriceInFCFA} FCFA)`;
        }

        if (reason) {
            message += ` - ${reason}`;
        }

        return message;
    }

    private async publishCouponUpdatedEvent(
        coupon: NegotiationCoupon,
        negotiation: any,
        conversation: any,
        announceInfo: any,
        originalCoupon: NegotiationCoupon,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                couponId: coupon.id,
                negotiationId: negotiation.id,
                conversationId: negotiation.conversationId,
                sellerId: conversation.sellerId,
                buyerId: conversation.buyerId,
                announceId: negotiation.announceId,
                announceTitle: announceInfo?.title ?? null,
                code: coupon.code,
                finalPrice: coupon.finalPrice,
                finalPriceInFCFA: coupon.finalPriceInFCFA,
                previousFinalPrice: originalCoupon.finalPrice,
                previousFinalPriceInFCFA: originalCoupon.finalPriceInFCFA,
                version: coupon.version,
                previousVersion: coupon.version - 1,
                timestamp: new Date().toISOString()
            };

            await this.kafkaProducer.sendCouponUpdated(payload, logger.getCorrelationId());

            logger.info('Coupon updated event published to Kafka', {
                couponId: coupon.id,
                version: coupon.version,
                topic: 'escrow.coupon.updated'
            });
        } catch (error) {
            logger.error('Failed to publish coupon updated event', error as Error, {
                couponId: coupon.id,
                version: coupon.version
            });
        }
    }
}
