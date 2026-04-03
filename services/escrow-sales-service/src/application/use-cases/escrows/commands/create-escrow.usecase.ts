import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
import { v4 as uuidv4 } from 'uuid';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { CreateEscrowCommand } from './create-escrow.command';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { OrderRepository } from '../../../ports/order.repository';
import { Escrow } from '../../../../domain/entities/escrow.entity';
import { OrderPricingBreakdownService } from '../../../services/order-pricing-breakdown.service';

import { ESCROW_REPOSITORY, ORDER_REPOSITORY } from '../../../common/injection-tokens';

export interface CreateEscrowResponse {
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    amount: number;
    amountInFCFA: number;
    status: string;
    shippingId?: string;
    shippingStatus?: string;
    message: string;
}

@Injectable()
export class CreateEscrowUseCase {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        private readonly orderPricingBreakdownService: OrderPricingBreakdownService,
        private readonly kafkaProducer: KafkaProducerService,
        private readonly logger: LoggerService
    ) { }

    async execute(command: CreateEscrowCommand, requestLogger?: LoggerService): Promise<Result<CreateEscrowResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('CreateEscrowUseCase', {
            orderId: command.orderId,
            buyerId: command.buyerId,
            sellerId: command.sellerId,
            amount: command.amount
        });

        try {
            // Validation des paramètres d'entrée
            if (!command.orderId || typeof command.orderId !== 'string' || command.orderId.trim() === '') {
                return Result.failure('Invalid orderId provided');
            }

            if (!command.buyerId || typeof command.buyerId !== 'string' || command.buyerId.trim() === '') {
                return Result.failure('Invalid buyerId provided');
            }

            if (!command.sellerId || typeof command.sellerId !== 'string' || command.sellerId.trim() === '') {
                return Result.failure('Invalid sellerId provided');
            }

            if (!command.amount || typeof command.amount !== 'number' || command.amount <= 0) {
                return Result.failure('Invalid amount provided');
            }

            const cleanOrderId = command.orderId.trim();
            const cleanBuyerId = command.buyerId.trim();
            const cleanSellerId = command.sellerId.trim();

            // 1. Vérifier qu'un escrow n'existe pas déjà pour cette combinaison order/seller
            const existingEscrow = await this.escrowRepository.findByOrderAndSeller(cleanOrderId, cleanSellerId);

            if (existingEscrow) {
                logger.warn('Escrow already exists for this order and seller', {
                    orderId: cleanOrderId,
                    sellerId: cleanSellerId,
                    existingEscrowId: existingEscrow.id
                });
                return Result.failure('Escrow already exists for this order and seller');
            }

            // 2. Créer l'entité Escrow
            const escrowId = uuidv4();
            const escrow = Escrow.create(
                escrowId,
                cleanOrderId,
                cleanBuyerId,
                cleanSellerId,
                command.amount
            );

            // 3. Bloquer les fonds immédiatement (business rule)
            const escrowWithLockedFunds = escrow.lockFunds();

            // 4. Récupérer l'Order pour obtenir le relayPointId
            let order;
            try {
                order = await this.orderRepository.findById(cleanOrderId);
                if (!order) {
                    return Result.failure('Order not found');
                }
            } catch (error) {
                logger.error('Failed to find order', error as Error, {
                    orderId: cleanOrderId
                });
                return Result.failure('Failed to retrieve order information');
            }

            // 5. Sauvegarder l'escrow avec les fonds bloqués
            let savedEscrow;
            try {
                savedEscrow = await this.escrowRepository.save(escrowWithLockedFunds);
            } catch (error) {
                logger.error('Failed to save escrow', error as Error, {
                    orderId: cleanOrderId,
                    sellerId: cleanSellerId,
                    amount: command.amount
                });
                return Result.failure('Failed to create escrow');
            }

            // 6. L'escrow est créé sans shippingId initialement
            // Le shippingId sera assigné via événement PACKAGE_GENERATED du service logistics

            logger.info('Escrow created successfully, waiting for package generated event', {
                escrowId: savedEscrow.id,
                orderId: cleanOrderId,
                sellerId: cleanSellerId
            });

            const orderPricingBreakdown = await this.orderPricingBreakdownService.calculate(order.items);

            await this.kafkaProducer.sendEscrowFundsLocked({
                escrowId: savedEscrow.id,
                orderId: savedEscrow.orderId,
                buyerId: savedEscrow.buyerId,
                sellerId: savedEscrow.sellerId,
                financialOwnerType: 'USER',
                financialOwnerId: savedEscrow.sellerId,
                counterpartyType: 'USER',
                counterpartyId: savedEscrow.buyerId,
                platformOwnerId: 'lebonplan',
                amount: savedEscrow.amount,
                amountInFCFA: savedEscrow.amountInFCFA,
                platformFeeAmount:
                    orderPricingBreakdown.platformAnnouncementFees.get(savedEscrow.sellerId) ?? 0,
                shippingId: savedEscrow.shippingId ?? null,
                relayPointId: order.relayPointId ?? null,
                lockedAt: new Date().toISOString(),
                sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED
            });

            // 8. Préparer la réponse
            const response: CreateEscrowResponse = {
                escrowId: savedEscrow.id,
                orderId: savedEscrow.orderId,
                buyerId: savedEscrow.buyerId,
                sellerId: savedEscrow.sellerId,
                amount: savedEscrow.amount,
                amountInFCFA: savedEscrow.amountInFCFA,
                status: savedEscrow.status,
                message: `Escrow created successfully. Funds locked for seller ${cleanSellerId}.`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('CreateEscrowUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('CreateEscrowUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in CreateEscrowUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    orderId: command.orderId,
                    sellerId: command.sellerId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in CreateEscrowUseCase', error as Error, {
                orderId: command.orderId,
                sellerId: command.sellerId
            });
            return Result.failure('An unexpected error occurred while creating escrow');
        }
    }
}
