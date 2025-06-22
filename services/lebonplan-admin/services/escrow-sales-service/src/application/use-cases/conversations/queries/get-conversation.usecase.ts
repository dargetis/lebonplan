import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Conversation } from '../../../../domain/entities/conversation.entity';
import { NegotiationStatus } from '../../../../domain/entities/negotiation.entity';
import { Result } from '../../../common/result';
import { GetConversationQuery } from './get-conversation.query';
import { ConversationResponse, NegotiationSummary } from '../../../../infrastructure/dto/responses/conversation.response';
import { ConversationMessageResponse } from '../../../../infrastructure/dto/responses/message.response';

// Import repository interfaces and tokens
import { ConversationRepository } from '../../../ports/conversation.repository';
import { MessageRepository } from '../../../ports/message.repository';
import { NegotiationRepository } from '../../../ports/negotiation.repository';
import { MessageCouponRepository } from '../../../ports/message-coupon.repository';
import { MessageNegotiationRepository } from '../../../ports/message-negotiation.repository';
import { CouponRepository } from '../../../ports/coupon.repository';
import { AnnounceService } from '../../../ports/announce.service';
import { 
    CONVERSATION_REPOSITORY, 
    MESSAGE_REPOSITORY, 
    NEGOTIATION_REPOSITORY,
    MESSAGE_COUPON_REPOSITORY,
    MESSAGE_NEGOTIATION_REPOSITORY,
    COUPON_REPOSITORY,
    ANNOUNCE_SERVICE
} from '../../../common/injection-tokens';

@Injectable()
export class GetConversationUseCase {
    constructor(
        @Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository: ConversationRepository,
        @Inject(MESSAGE_REPOSITORY) private readonly messageRepository: MessageRepository,
        @Inject(NEGOTIATION_REPOSITORY) private readonly negotiationRepository: NegotiationRepository,
        @Inject(MESSAGE_COUPON_REPOSITORY) private readonly messageCouponRepository: MessageCouponRepository,
        @Inject(MESSAGE_NEGOTIATION_REPOSITORY) private readonly messageNegotiationRepository: MessageNegotiationRepository,
        @Inject(COUPON_REPOSITORY) private readonly couponRepository: CouponRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly logger: LoggerService
    ) { }

    async execute(query: GetConversationQuery): Promise<Result<ConversationResponse>> {
        const startTime = Date.now();

        this.logger.logUseCaseStart('GetConversationUseCase', {
            conversationId: query.conversationId,
            userId: query.userId
        });

        try {
            // 1. Récupérer la conversation
            const conversation = await this.conversationRepository.findById(query.conversationId);

            if (!conversation) {
                this.logger.warn('Conversation not found', {
                    conversationId: query.conversationId,
                    userId: query.userId
                });
                return Result.failure('Conversation not found');
            }

            // 2. Vérifier que l'utilisateur est participant
            if (!conversation.isParticipant(query.userId)) {
                this.logger.warn('User not authorized to view conversation', {
                    conversationId: query.conversationId,
                    userId: query.userId,
                    buyerId: conversation.buyerId,
                    sellerId: conversation.sellerId
                });
                return Result.failure('Not authorized to view this conversation');
            }

            // 3. Récupérer les messages récents (derniers 50)
            const paginatedMessages = await this.messageRepository.findByConversationId(
                conversation.id, 
                { limit: 50 }
            );

            // 4. Récupérer les négociations
            const negotiations = await this.negotiationRepository.findByConversationId(conversation.id);

            // 5. Récupérer les titres des annonces pour les négociations
            const announceIds = [...new Set(negotiations.map(nego => nego.announceId))]; // Remove duplicates
            const announces = announceIds.length > 0 
                ? await this.announceService.getMultipleAnnounces(announceIds)
                : [];
            
            // Create a map for quick lookup
            const announceMap = new Map(announces.map(announce => [announce.id, announce]));

            // 6. Récupérer les coupons associés aux messages (batch query for performance)
            const messageIds = paginatedMessages.messages.map(msg => msg.id);
            const messageCoupons = messageIds.length > 0 
                ? await this.messageCouponRepository.findByMessageIds(messageIds)
                : [];
            
            // Create a map for quick lookup
            const messageCouponMap = new Map(
                messageCoupons.map(coupon => [coupon.messageId, coupon])
            );

            // 7. Récupérer les NegotiationCoupons pour déterminer les versions actuelles
            // Un coupon par négociation, donc récupérer par negotiationId
            const negotiationCoupons = await Promise.all(
                negotiations.map(async (negotiation) => {
                    const coupon = await this.couponRepository.findByNegotiationId(negotiation.id);
                    return coupon ? { negotiationId: negotiation.id, coupon } : null;
                })
            );
            
            // Create map for negotiation to current coupon version
            const negotiationCouponMap = new Map(
                negotiationCoupons
                    .filter(item => item !== null)
                    .map(item => [item!.negotiationId, item!.coupon])
            );
            
            // Create map for couponId to current version (pour les MessageCoupons)
            const currentCouponVersionMap = new Map(
                negotiationCoupons
                    .filter(item => item !== null)
                    .map(item => [item!.coupon.id, item!.coupon.version])
            );

            // 8. Récupérer les associations MessageNegotiation (batch query for performance)
            const messageNegotiations = messageIds.length > 0 
                ? await this.messageNegotiationRepository.findByMessageIds(messageIds)
                : [];
            
            // Create map for message to negotiation associations (use first association if multiple)
            const messageNegotiationMap = new Map();
            messageNegotiations.forEach(association => {
                if (!messageNegotiationMap.has(association.messageId)) {
                    messageNegotiationMap.set(association.messageId, association.negotiationId);
                }
            });

            // 9. Déterminer l'état d'archivage pour l'utilisateur
            const isArchivedByUser = query.userId === conversation.buyerId 
                ? conversation.archivedByBuyer 
                : conversation.archivedBySeller;

            const isArchivedByOther = query.userId === conversation.buyerId 
                ? conversation.archivedBySeller 
                : conversation.archivedByBuyer;

            // 7. Dernière activité
            const lastMessageAt = paginatedMessages.messages.length > 0 
                ? new Date(paginatedMessages.messages[0].createdAt) 
                : undefined;

            // 8. Préparer la réponse
            const response: ConversationResponse = {
                conversationId: conversation.id,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                isArchivedByUser,
                isArchivedByOther,
                isArchivedByBoth: conversation.isArchivedByBoth,
                messageCount: paginatedMessages.totalCount,
                negotiationCount: negotiations.length,
                lastMessageAt,
                createdAt: conversation.createdAt,
                updatedAt: conversation.updatedAt,
                recentMessages: paginatedMessages.messages.map(msg => {
                    const messageCoupon = messageCouponMap.get(msg.id);
                    const currentVersion = messageCoupon ? currentCouponVersionMap.get(messageCoupon.couponId) : undefined;
                    const linkedNegotiationId = messageNegotiationMap.get(msg.id);
                    
                    return {
                        messageId: msg.id,
                        conversationId: conversation.id,
                        senderId: msg.senderId,
                        message: msg.content,
                        type: msg.type,
                        isSystemMessage: msg.isSystemMessage,
                        negotiationId: linkedNegotiationId,
                        messageCoupon: messageCoupon ? {
                            couponId: messageCoupon.couponId,
                            couponVersion: messageCoupon.couponVersion,
                            isActionable: currentVersion ? messageCoupon.isActionable(currentVersion) : false
                        } : undefined,
                        createdAt: msg.createdAt
                    };
                }),
                negotiations: negotiations.map(nego => {
                    const announce = announceMap.get(nego.announceId);
                    return {
                        negotiationId: nego.id,
                        announceId: nego.announceId,
                        announceTitle: announce?.title || `Product ${nego.announceId}`, // Fallback to ID if announce not found
                        proposedPrice: nego.proposedPrice,
                        proposedPriceInFCFA: nego.proposedPrice / 100,
                        status: nego.status,
                        isActive: nego.status === NegotiationStatus.PENDING || nego.status === NegotiationStatus.ONGOING,
                        createdAt: nego.createdAt
                    };
                })
            };

            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetConversationUseCase', true, duration, {
                conversationId: conversation.id,
                messageCount: paginatedMessages.totalCount,
                negotiationCount: negotiations.length,
                announcesFound: announces.length,
                uniqueAnnounceIds: announceIds.length,
                messageCouponsFound: messageCouponMap.size,
                negotiationCouponsFound: negotiationCouponMap.size,
                messageNegotiationAssociations: messageNegotiationMap.size,
                messagesLinkedToNegotiations: messageNegotiationMap.size,
                actionableCoupons: Array.from(messageCouponMap.values()).filter(mc => {
                    const currentVersion = currentCouponVersionMap.get(mc.couponId);
                    return currentVersion ? mc.isActionable(currentVersion) : false;
                }).length
            });

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            this.logger.logUseCaseEnd('GetConversationUseCase', false, duration);

            this.logger.error('Unexpected error in GetConversationUseCase', error as Error, {
                conversationId: query.conversationId,
                userId: query.userId
            });

            return Result.failure('An unexpected error occurred while retrieving conversation');
        }
    }
}