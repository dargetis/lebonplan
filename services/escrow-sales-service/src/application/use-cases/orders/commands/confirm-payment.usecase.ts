import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { ConfirmPaymentCommand } from './confirm-payment.command';
import { OrderRepository } from '../../../ports/order.repository';
import { CreateEscrowUseCase } from '../../escrows/commands/create-escrow.usecase';
import { CreateEscrowCommand } from '../../escrows/commands/create-escrow.command';
import { OrderPricingBreakdownService } from '../../../services/order-pricing-breakdown.service';
import { AnnounceService } from '../../../ports/announce.service';

import { ORDER_REPOSITORY } from '../../../common/injection-tokens';
import { ANNOUNCE_SERVICE } from '../../../common/injection-tokens';

export interface EscrowCreatedInfo {
    escrowId: string;
    sellerId: string;
    amount: number;
    amountInFCFA: number;
}

export interface ConfirmPaymentResponse {
    orderId: string;
    paymentId: string;
    totalAmount: number;
    totalAmountInFCFA: number;
    status: string;
    escrowsCreated: EscrowCreatedInfo[];
    message: string;
}

@Injectable()
export class ConfirmPaymentUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        @Inject(ANNOUNCE_SERVICE) private readonly announceService: AnnounceService,
        private readonly createEscrowUseCase: CreateEscrowUseCase,
        private readonly orderPricingBreakdownService: OrderPricingBreakdownService,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(command: ConfirmPaymentCommand, requestLogger?: LoggerService): Promise<Result<ConfirmPaymentResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('ConfirmPaymentUseCase', {
            orderId: command.orderId,
            paymentId: command.paymentId
        });

        try {
            // Validation des paramètres d'entrée
            if (!command.orderId || typeof command.orderId !== 'string' || command.orderId.trim() === '') {
                logger.error('Invalid orderId in ConfirmPaymentCommand', new Error('OrderId must be a non-empty string'), {
                    orderId: command.orderId,
                    orderIdType: typeof command.orderId,
                    paymentId: command.paymentId
                });
                return Result.failure('Invalid orderId provided');
            }

            if (!command.paymentId || typeof command.paymentId !== 'string' || command.paymentId.trim() === '') {
                logger.error('Invalid paymentId in ConfirmPaymentCommand', new Error('PaymentId must be a non-empty string'), {
                    orderId: command.orderId,
                    paymentId: command.paymentId,
                    paymentIdType: typeof command.paymentId
                });
                return Result.failure('Invalid paymentId provided');
            }

            const cleanOrderId = command.orderId.trim();
            const cleanPaymentId = command.paymentId.trim();

            // 1. Récupérer la commande avec gestion d'erreur Prisma
            let order;
            try {
                order = await this.orderRepository.findById(cleanOrderId);
            } catch (error) {
                logger.error('Error finding order by ID', error as Error, {
                    orderId: cleanOrderId
                });

                // Si c'est une erreur de validation Prisma, c'est probablement un ID invalide
                if (error.name === 'PrismaClientValidationError') {
                    return Result.failure('Invalid order ID format');
                }

                // Pour les autres erreurs, propager l'erreur
                throw error;
            }

            if (!order) {
                logger.warn('Order not found for payment confirmation', {
                    orderId: cleanOrderId,
                    paymentId: cleanPaymentId
                });
                return Result.failure('Order not found');
            }

            // 2. Idempotence : si la commande est déjà confirmée (ou au-delà dans le
            // cycle de vie), l'événement a déjà été traité. On retourne un succès
            // "no-op" pour acquitter le message Kafka sans rejouer la logique.
            if (!order.isPending && !order.isPaymentRequested) {
                if (order.isCancelled) {
                    // Paiement encaissé pour une commande annulée : anomalie qui
                    // nécessite une revue manuelle (remboursement éventuel). On
                    // n'échoue PAS le handler (sinon poison pill) — on logge fort.
                    logger.error(
                        'Received payment confirmation for a CANCELLED order — manual review required',
                        new Error('Payment completed on cancelled order'),
                        { orderId: cleanOrderId, paymentId: cleanPaymentId, currentStatus: order.status },
                    );
                } else {
                    logger.info('Payment already confirmed for order, skipping (idempotent)', {
                        orderId: cleanOrderId,
                        paymentId: cleanPaymentId,
                        currentStatus: order.status,
                    });
                }

                return Result.success({
                    orderId: order.id,
                    paymentId: cleanPaymentId,
                    totalAmount: order.totalAmount,
                    totalAmountInFCFA: order.totalAmountInFCFA,
                    status: order.status,
                    escrowsCreated: [],
                    message: `Payment confirmation skipped (order already in status ${order.status})`,
                });
            }

            // 3. Confirmer le paiement et mettre à jour la commande.
            // confirmPayment() accepte PENDING et PAYMENT_REQUESTED (cf. order.entity).
            const updatedOrder = order.confirmPayment();

            try {
                await this.orderRepository.update(updatedOrder);
            } catch (error) {
                logger.error('Failed to update order after payment confirmation', error as Error, {
                    orderId: cleanOrderId,
                    paymentId: cleanPaymentId
                });
                // Erreur transitoire (DB) : on la propage pour déclencher un retry
                // Kafka, au lieu de la transformer en échec définitif acquitté.
                throw error;
            }

            // 4. Décrémenter le stock des annonces payées
            const stockDecremented = await this.decrementAnnouncementStocks(updatedOrder, logger);
            if (!stockDecremented) {
                return Result.failure('Payment confirmed but announcement stock synchronization failed');
            }

            // 5. Demander la création des escrows pour chaque vendeur
            const escrowsCreated = await this.requestEscrowsCreation(updatedOrder, logger);

            // 6. Publier l'événement Kafka
            await this.publishPaymentConfirmedEvent(updatedOrder, escrowsCreated, cleanPaymentId, logger);

            // 7. Préparer la réponse
            const response: ConfirmPaymentResponse = {
                orderId: order.id,
                paymentId: cleanPaymentId,
                totalAmount: order.totalAmount,
                totalAmountInFCFA: order.totalAmountInFCFA,
                status: updatedOrder.status,
                escrowsCreated,
                message: `Payment confirmed successfully. ${escrowsCreated.length} escrow funds lock requested.`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmPaymentUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmPaymentUseCase', false, duration);

            if (error instanceof DomainError) {
                // Erreur métier : NON rejouable → on la renvoie en Result.failure
                // pour que le handler acquitte le message (pas de poison pill).
                logger.warn(`Domain error in ConfirmPaymentUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    orderId: command.orderId,
                    paymentId: command.paymentId
                });
                return Result.failure(error.message);
            }

            // Erreur inattendue (DB indisponible, etc.) : potentiellement TRANSITOIRE.
            // On la propage comme exception pour bénéficier du retry (executeWithRetry
            // côté handler + redélivrance Kafka), au lieu de l'acquitter définitivement.
            logger.error('Unexpected error in ConfirmPaymentUseCase', error as Error, {
                orderId: command.orderId,
                paymentId: command.paymentId
            });
            throw error;
        }
    }

    private async decrementAnnouncementStocks(order: any, logger: LoggerService): Promise<boolean> {
        try {
            const quantitiesByAnnounce = new Map<string, number>();

            for (const item of order.items ?? []) {
                if (!item?.announceId || typeof item.quantity !== 'number' || item.quantity <= 0) {
                    continue;
                }

                quantitiesByAnnounce.set(
                    item.announceId,
                    (quantitiesByAnnounce.get(item.announceId) ?? 0) + item.quantity,
                );
            }

            if (quantitiesByAnnounce.size === 0) {
                logger.warn('No announcement stock to decrement for confirmed order', {
                    orderId: order.id,
                });
                return true;
            }

            await this.announceService.decrementStockBatch(
                Array.from(quantitiesByAnnounce.entries()).map(([announceId, quantity]) => ({
                    announceId,
                    quantity,
                })),
            );

            logger.info('Announcement stock decremented after payment confirmation', {
                orderId: order.id,
                announcementsCount: quantitiesByAnnounce.size,
                decrements: Array.from(quantitiesByAnnounce.entries()).map(([announceId, quantity]) => ({
                    announceId,
                    quantity,
                })),
            });

            return true;
        } catch (error) {
            logger.error('Failed to decrement announcement stock after payment confirmation', error as Error, {
                orderId: order.id,
            });
            return false;
        }
    }

    private async requestEscrowsCreation(order: any, logger: LoggerService): Promise<EscrowCreatedInfo[]> {
        const escrowsCreated: EscrowCreatedInfo[] = [];

        try {
            const breakdown = await this.orderPricingBreakdownService.calculate(order.items);

            if (breakdown.sellerNetAmounts.size === 0) {
                logger.warn('No seller settlement amounts resolved for order', {
                    orderId: order.id,
                });
                return escrowsCreated;
            }

            // Créer un escrow pour chaque vendeur (appel direct)
            for (const [sellerId, amount] of breakdown.sellerNetAmounts) {
                try {
                    // Validation des données du vendeur
                    if (!sellerId || typeof sellerId !== 'string' || sellerId.trim() === '') {
                        logger.warn('Invalid sellerId in order, skipping escrow creation', {
                            orderId: order.id,
                            sellerId,
                            amount
                        });
                        continue;
                    }

                    if (!amount || typeof amount !== 'number' || amount <= 0) {
                        logger.warn('Invalid amount for seller, skipping escrow creation', {
                            orderId: order.id,
                            sellerId,
                            amount,
                            amountType: typeof amount
                        });
                        continue;
                    }

                    // Appel direct au CreateEscrowUseCase (au lieu de Kafka)
                    const createEscrowCommand = new CreateEscrowCommand(
                        order.id,
                        order.buyerId,
                        sellerId.trim(),
                        amount
                    );

                    const escrowResult = await this.createEscrowUseCase.execute(createEscrowCommand, logger);

                    if (escrowResult.isSuccess) {
                        escrowsCreated.push({
                            escrowId: escrowResult.value.escrowId,
                            sellerId: escrowResult.value.sellerId,
                            amount: escrowResult.value.amount,
                            amountInFCFA: escrowResult.value.amountInFCFA
                        });

                        logger.info('Escrow created successfully for seller', {
                            escrowId: escrowResult.value.escrowId,
                            orderId: order.id,
                            sellerId: sellerId.trim(),
                            amount
                        });
                    } else {
                        logger.error('Failed to create escrow for seller', new Error(escrowResult.error), {
                            orderId: order.id,
                            sellerId: sellerId.trim(),
                            amount,
                            error: new Error(escrowResult.error)
                        });
                        // Continue avec les autres vendeurs
                    }

                } catch (error) {
                    logger.error('Failed to create escrow for seller', error as Error, {
                        orderId: order.id,
                        sellerId,
                        amount,
                        errorMessage: error.message
                    });
                    // Continue avec les autres vendeurs
                }
            }
        } catch (error) {
            logger.error('Error while processing escrows creation', error as Error, {
                orderId: order.id
            });
        }

        return escrowsCreated;
    }

    private getAnnounceIdsBySeller(orderItems: any[]): Record<string, string[]> {
        const announceIdsBySeller: Record<string, string[]> = {};
        
        for (const item of orderItems) {
            const sellerId = item.sellerId;
            const announceId = item.announceId;
            
            if (!announceIdsBySeller[sellerId]) {
                announceIdsBySeller[sellerId] = [];
            }
            
            if (!announceIdsBySeller[sellerId].includes(announceId)) {
                announceIdsBySeller[sellerId].push(announceId);
            }
        }
        
        return announceIdsBySeller;
    }

    private getSellerItemNames(orderItems: any[]): Record<string, string[]> {
        const sellerItemNames: Record<string, string[]> = {};

        for (const item of orderItems ?? []) {
            const sellerId = item?.sellerId;
            const itemName = item?.name?.trim();

            if (!sellerId || !itemName) {
                continue;
            }

            if (!sellerItemNames[sellerId]) {
                sellerItemNames[sellerId] = [];
            }

            if (!sellerItemNames[sellerId].includes(itemName)) {
                sellerItemNames[sellerId].push(itemName);
            }
        }

        return sellerItemNames;
    }

    private async publishPaymentConfirmedEvent(
        order: any,
        escrowsCreated: EscrowCreatedInfo[],
        paymentId: string,
        logger: LoggerService
    ): Promise<void> {
        try {
            const isManual = order.fulfillmentMode === 'MANUAL';

            // Récupérer les announceIds par vendeur depuis les items de la commande
            const announceIdsBySeller = this.getAnnounceIdsBySeller(order.items);
            const sellerItemNames = this.getSellerItemNames(order.items);
            const breakdown = await this.orderPricingBreakdownService.calculate(order.items);

            // Les infos logistiques ne concernent que les commandes LOGISTICS.
            // Pour MANUAL, on émet quand même l'événement (sans données de routage)
            // afin que notifications-service pousse le SSE `order.updated` à
            // l'acheteur — le consumer logistique, lui, ignore les commandes MANUAL.
            let calculatedRoutesId = '';
            let selectedRoutes = '[]';
            if (!isManual) {
                const logisticsInfo = await this.orderRepository.getLogisticsInfo(order.id);
                calculatedRoutesId = logisticsInfo?.calculatedRoutesId || '';
                selectedRoutes = logisticsInfo?.selectedRoutes || '[]';
            }

            const payload = {
                orderId: order.id,
                buyerId: order.buyerId,
                fulfillmentMode: order.fulfillmentMode, // permet à logistics d'ignorer le MANUAL
                relayPointId: order.relayPointId, // BUG FIX: Inclure le relayPointId de la commande
                calculatedRoutesId, // ✅ AJOUTÉ
                selectedRoutes,
                paymentId,
                amount: order.totalAmount,
                amountInFCFA: order.totalAmountInFCFA,
                status: order.status,
                escrowsCreated,
                uniqueSellers: order.uniqueSellers,
                sellerSettlementAmounts: Object.fromEntries(breakdown.sellerNetAmounts),
                sellerAnnouncementPlatformFees: Object.fromEntries(breakdown.platformAnnouncementFees),
                announceIdsBySeller, // ✅ AJOUTÉ : announceIds par vendeur pour logistics
                sellerItemNames,
                confirmedAt: new Date()
            };

            await this.kafkaProducer.sendEscrowPaymentCompleted(payload, logger.getCorrelationId());

            logger.info('Payment confirmed event published to Kafka', {
                orderId: order.id,
                paymentId,
                fulfillmentMode: order.fulfillmentMode,
                escrowCount: escrowsCreated.length,
                topic: 'escrow.payment.completed'
            });
        } catch (error) {
            // Ne pas faire échouer le use case si l'événement Kafka échoue
            logger.error('Failed to publish payment confirmed event', error as Error, {
                orderId: order.id,
                paymentId,
                errorMessage: error.message
            });
        }
    }
}
