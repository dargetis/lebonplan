import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { v4 as uuidv4 } from 'uuid';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { CreateEscrowCommand } from './create-escrow.command';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { OrderRepository } from '../../../ports/order.repository';
import { LogisticsService } from '../../../ports/logistics.service';
import { Escrow } from '../../../../domain/entities/escrow.entity';

import { ESCROW_REPOSITORY, ORDER_REPOSITORY, LOGISTICS_SERVICE } from '../../../common/injection-tokens';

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
        @Inject(LOGISTICS_SERVICE) private readonly logisticsService: LogisticsService,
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

            // 6. Créer la demande de livraison dans Logistics Service
            let shippingResponse;
            try {
                shippingResponse = await this.logisticsService.createShippingRequest({
                    escrowId: savedEscrow.id,
                    orderId: savedEscrow.orderId,
                    sellerId: savedEscrow.sellerId,
                    buyerId: savedEscrow.buyerId,
                    relayPointId: order.relayPointId
                });

                logger.info('Shipping request created successfully', {
                    escrowId: savedEscrow.id,
                    shippingId: shippingResponse.shippingId,
                    orderId: cleanOrderId
                });

            } catch (error) {
                logger.error('Failed to create shipping request', error as Error, {
                    escrowId: savedEscrow.id,
                    orderId: cleanOrderId,
                    sellerId: cleanSellerId
                });

                // Ne pas faire échouer l'escrow si la logistique échoue
                // On peut assigner le shipping plus tard
                shippingResponse = null;
            }

            // 7. Mettre à jour l'escrow avec le shippingId si disponible
            let finalEscrow = savedEscrow;
            if (shippingResponse?.shippingId) {
                try {
                    const escrowWithShipping = savedEscrow.assignShipping(shippingResponse.shippingId);
                    finalEscrow = await this.escrowRepository.update(escrowWithShipping);
                } catch (error) {
                    logger.warn('Failed to assign shipping to escrow', {
                        escrowId: savedEscrow.id,
                        shippingId: shippingResponse.shippingId,
                        error: error.message
                    });
                    // Continuer avec l'escrow sans shipping assigné
                }
            }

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