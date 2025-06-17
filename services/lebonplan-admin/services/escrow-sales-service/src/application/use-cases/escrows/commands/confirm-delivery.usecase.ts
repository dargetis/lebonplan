import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { ConfirmDeliveryCommand } from './confirm-delivery.command';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { SendMoneyToSellerUseCase } from './send-money-to-seller.usecase';
import { SendMoneyToSellerCommand } from './send-money-to-seller.command';

import { ESCROW_REPOSITORY } from '../../../common/injection-tokens';

export interface ConfirmDeliveryResponse {
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    status: string;
    amount: number;
    amountInFCFA: number;
    deliveredAt: Date;
    fundsReleasedAt: Date;
    transferId?: string;
    transferStatus?: string;
    message: string;
}

@Injectable()
export class ConfirmDeliveryUseCase {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly sendMoneyToSellerUseCase: SendMoneyToSellerUseCase,
        private readonly logger: LoggerService
    ) { }

    async execute(command: ConfirmDeliveryCommand, requestLogger?: LoggerService): Promise<Result<ConfirmDeliveryResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('ConfirmDeliveryUseCase', {
            escrowId: command.escrowId,
            shippingId: command.shippingId,
            buyerId: command.buyerId,
            sellerId: command.sellerId,
            confirmedBy: command.confirmedBy
        });

        try {
            // Validation des paramètres d'entrée
            if (!command.escrowId || typeof command.escrowId !== 'string' || command.escrowId.trim() === '') {
                return Result.failure('Invalid escrowId provided');
            }

            if (!command.buyerId || typeof command.buyerId !== 'string' || command.buyerId.trim() === '') {
                return Result.failure('Invalid buyerId provided');
            }

            if (!command.sellerId || typeof command.sellerId !== 'string' || command.sellerId.trim() === '') {
                return Result.failure('Invalid sellerId provided');
            }

            // 1. Récupérer l'escrow
            const escrow = await this.escrowRepository.findById(command.escrowId);

            if (!escrow) {
                logger.warn('Escrow not found for delivery confirmation', {
                    escrowId: command.escrowId,
                    shippingId: command.shippingId
                });
                return Result.failure('Escrow not found');
            }

            // 2. Vérifier que l'escrow correspond bien au shipping et aux participants
            if (escrow.shippingId !== command.shippingId) {
                logger.warn('Shipping ID mismatch in escrow', {
                    escrowId: command.escrowId,
                    expectedShippingId: escrow.shippingId,
                    receivedShippingId: command.shippingId
                });
                return Result.failure('Shipping ID mismatch');
            }

            if (escrow.buyerId !== command.buyerId || escrow.sellerId !== command.sellerId) {
                logger.warn('Participant mismatch in escrow', {
                    escrowId: command.escrowId,
                    expectedBuyerId: escrow.buyerId,
                    expectedSellerId: escrow.sellerId,
                    receivedBuyerId: command.buyerId,
                    receivedSellerId: command.sellerId
                });
                return Result.failure('Participant mismatch');
            }

            // 3. Vérifier que l'escrow peut être marqué comme livré
            if (!escrow.canBeDelivered()) {
                logger.warn('Escrow cannot be marked as delivered', {
                    escrowId: command.escrowId,
                    currentStatus: escrow.status
                });
                return Result.failure(`Cannot mark escrow as delivered. Current status: ${escrow.status}`);
            }

            // 4. Marquer l'escrow comme livré (business logic)
            const deliveredEscrow = escrow.markAsDelivered();
            await this.escrowRepository.update(deliveredEscrow);

            // 5. Libérer automatiquement les fonds (business rule)
            const fundsReleasedEscrow = deliveredEscrow.releaseFunds();
            await this.escrowRepository.update(fundsReleasedEscrow);

            // 6. Déclencher le paiement au vendeur via SendMoneyToSellerUseCase
            let transferId: string | undefined;
            let transferStatus: string | undefined;

            try {
                const sendMoneyCommand = new SendMoneyToSellerCommand(
                    fundsReleasedEscrow.id,
                    `Escrow funds release for order ${fundsReleasedEscrow.orderId}`,
                    {
                        buyerId: fundsReleasedEscrow.buyerId,
                        shippingId: command.shippingId,
                        deliveredAt: command.deliveredAt.toISOString(),
                        confirmedBy: command.confirmedBy
                    }
                );

                const transferResult = await this.sendMoneyToSellerUseCase.execute(sendMoneyCommand, logger);

                if (transferResult.isSuccess) {
                    transferId = transferResult.value.transferId;
                    transferStatus = transferResult.value.transferStatus;

                    logger.info('Seller payment initiated successfully via Use Case', {
                        escrowId: fundsReleasedEscrow.id,
                        transferId: transferResult.value.transferId,
                        sellerId: fundsReleasedEscrow.sellerId,
                        amount: transferResult.value.amount,
                        amountInFCFA: transferResult.value.amountInFCFA,
                        fee: transferResult.value.fee,
                        status: transferResult.value.transferStatus
                    });
                } else {
                    logger.error('Failed to initiate seller payment via Use Case', new Error(transferResult.error), {
                        escrowId: fundsReleasedEscrow.id,
                        sellerId: fundsReleasedEscrow.sellerId,
                        error: new Error(transferResult.error)
                    });
                    transferStatus = 'PAYMENT_FAILED';
                }

            } catch (paymentError) {
                logger.error('Unexpected error during seller payment', paymentError as Error, {
                    escrowId: fundsReleasedEscrow.id,
                    sellerId: fundsReleasedEscrow.sellerId,
                    amount: fundsReleasedEscrow.amount
                });
                transferStatus = 'PAYMENT_ERROR';
            }

            // 7. Préparer la réponse
            const response: ConfirmDeliveryResponse = {
                escrowId: fundsReleasedEscrow.id,
                orderId: fundsReleasedEscrow.orderId,
                buyerId: fundsReleasedEscrow.buyerId,
                sellerId: fundsReleasedEscrow.sellerId,
                status: fundsReleasedEscrow.status,
                amount: fundsReleasedEscrow.amount,
                amountInFCFA: fundsReleasedEscrow.amountInFCFA,
                deliveredAt: command.deliveredAt,
                fundsReleasedAt: fundsReleasedEscrow.fundsReleasedAt!,
                transferId,
                transferStatus,
                message: transferId
                    ? `Package delivered and funds released. Transfer ${transferId} initiated to seller.`
                    : `Package delivered and funds released. Payment to seller failed - manual intervention required.`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmDeliveryUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmDeliveryUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in ConfirmDeliveryUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    escrowId: command.escrowId,
                    sellerId: command.sellerId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in ConfirmDeliveryUseCase', error as Error, {
                escrowId: command.escrowId,
                sellerId: command.sellerId
            });
            return Result.failure('An unexpected error occurred while confirming delivery');
        }
    }
}