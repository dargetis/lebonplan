import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { SendMoneyToSellerCommand } from './send-money-to-seller.command';
import { EscrowRepository } from '../../../ports/escrow.repository';
import { PaymentService } from '../../../ports/payment.service';

import { ESCROW_REPOSITORY, PAYMENT_SERVICE } from '../../../common/injection-tokens';

export interface SendMoneyToSellerResponse {
    escrowId: string;
    orderId: string;
    sellerId: string;
    amount: number;
    amountInFCFA: number;
    transferId: string;
    transferStatus: string;
    fee?: number;
    estimatedArrival?: Date;
    message: string;
}

@Injectable()
export class SendMoneyToSellerUseCase {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        @Inject(PAYMENT_SERVICE) private readonly paymentService: PaymentService,
        private readonly logger: LoggerService
    ) { }

    async execute(command: SendMoneyToSellerCommand, requestLogger?: LoggerService): Promise<Result<SendMoneyToSellerResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('SendMoneyToSellerUseCase', {
            escrowId: command.escrowId,
            reason: command.reason
        });

        try {
            // Validation des paramètres d'entrée
            if (!command.escrowId || typeof command.escrowId !== 'string' || command.escrowId.trim() === '') {
                return Result.failure('Invalid escrowId provided');
            }

            if (!command.reason || typeof command.reason !== 'string' || command.reason.trim() === '') {
                return Result.failure('Invalid reason provided');
            }

            // 1. Récupérer l'escrow
            const escrow = await this.escrowRepository.findById(command.escrowId);

            if (!escrow) {
                logger.warn('Escrow not found for money transfer', {
                    escrowId: command.escrowId
                });
                return Result.failure('Escrow not found');
            }

            // 2. Vérifier que l'escrow peut libérer les fonds
            if (!escrow.isFundsReleased) {
                logger.warn('Cannot send money - funds not released', {
                    escrowId: command.escrowId,
                    currentStatus: escrow.status
                });
                return Result.failure(`Cannot send money. Escrow status: ${escrow.status}. Funds must be released first.`);
            }

            // 3. Vérifier que l'escrow a un vendeur valide
            if (!escrow.sellerId || escrow.sellerId.trim() === '') {
                logger.warn('Invalid seller ID in escrow', {
                    escrowId: command.escrowId,
                    sellerId: escrow.sellerId
                });
                return Result.failure('Invalid seller ID in escrow');
            }

            // 4. Déclencher le paiement au vendeur via Payment Service
            let transferResponse;
            try {
                transferResponse = await this.paymentService.sendMoneyToSeller({
                    escrowId: escrow.id,
                    orderId: escrow.orderId,
                    sellerId: escrow.sellerId,
                    amount: escrow.amount,
                    reason: command.reason,
                    metadata: {
                        ...command.metadata,
                        buyerId: escrow.buyerId,
                        shippingId: escrow.shippingId,
                        initiatedAt: new Date().toISOString()
                    }
                });

                logger.info('Money transfer to seller initiated successfully', {
                    escrowId: escrow.id,
                    transferId: transferResponse.transferId,
                    sellerId: escrow.sellerId,
                    amount: transferResponse.amount,
                    amountInFCFA: transferResponse.amountInFCFA,
                    fee: transferResponse.fee,
                    status: transferResponse.status
                });

            } catch (paymentError) {
                logger.error('Failed to initiate money transfer to seller', paymentError as Error, {
                    escrowId: escrow.id,
                    sellerId: escrow.sellerId,
                    amount: escrow.amount,
                    reason: command.reason
                });
                return Result.failure(`Payment service error: ${paymentError.message}`);
            }

            // 5. Préparer la réponse
            const response: SendMoneyToSellerResponse = {
                escrowId: escrow.id,
                orderId: escrow.orderId,
                sellerId: escrow.sellerId,
                amount: transferResponse.amount,
                amountInFCFA: transferResponse.amountInFCFA,
                transferId: transferResponse.transferId,
                transferStatus: transferResponse.status,
                fee: transferResponse.fee,
                estimatedArrival: transferResponse.estimatedArrival,
                message: `Money transfer to seller initiated successfully. Transfer ID: ${transferResponse.transferId}`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('SendMoneyToSellerUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('SendMoneyToSellerUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in SendMoneyToSellerUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    escrowId: command.escrowId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in SendMoneyToSellerUseCase', error as Error, {
                escrowId: command.escrowId,
                reason: command.reason
            });
            return Result.failure('An unexpected error occurred while sending money to seller');
        }
    }
}