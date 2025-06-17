import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { ConfirmShippingCommand } from './confirm-shipping.command';
import { EscrowRepository } from '../../../ports/escrow.repository';

import { ESCROW_REPOSITORY } from '../../../common/injection-tokens';

export interface ConfirmShippingResponse {
    escrowId: string;
    orderId: string;
    sellerId: string;
    status: string;
    shippingId: string;
    trackingNumber: string;
    shippedAt: Date;
    message: string;
}

@Injectable()
export class ConfirmShippingUseCase {
    constructor(
        @Inject(ESCROW_REPOSITORY) private readonly escrowRepository: EscrowRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(command: ConfirmShippingCommand, requestLogger?: LoggerService): Promise<Result<ConfirmShippingResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('ConfirmShippingUseCase', {
            escrowId: command.escrowId,
            shippingId: command.shippingId,
            trackingNumber: command.trackingNumber
        });

        try {
            // Validation des paramètres d'entrée
            if (!command.escrowId || typeof command.escrowId !== 'string' || command.escrowId.trim() === '') {
                return Result.failure('Invalid escrowId provided');
            }

            if (!command.shippingId || typeof command.shippingId !== 'string' || command.shippingId.trim() === '') {
                return Result.failure('Invalid shippingId provided');
            }

            // 1. Récupérer l'escrow
            const escrow = await this.escrowRepository.findById(command.escrowId);

            if (!escrow) {
                logger.warn('Escrow not found for shipping confirmation', {
                    escrowId: command.escrowId,
                    shippingId: command.shippingId
                });
                return Result.failure('Escrow not found');
            }

            // 2. Vérifier que l'escrow correspond bien au shipping
            if (escrow.shippingId !== command.shippingId) {
                logger.warn('Shipping ID mismatch in escrow', {
                    escrowId: command.escrowId,
                    expectedShippingId: escrow.shippingId,
                    receivedShippingId: command.shippingId
                });
                return Result.failure('Shipping ID mismatch');
            }

            // 3. Vérifier que l'escrow peut être marqué comme expédié
            if (!escrow.canBeShipped()) {
                logger.warn('Escrow cannot be marked as shipped', {
                    escrowId: command.escrowId,
                    currentStatus: escrow.status
                });
                return Result.failure(`Cannot mark escrow as shipped. Current status: ${escrow.status}`);
            }

            // 4. Marquer l'escrow comme expédié (business logic)
            const shippedEscrow = escrow.markAsShipped();

            // 5. Sauvegarder les modifications
            await this.escrowRepository.update(shippedEscrow);

            // 6. Préparer la réponse
            const response: ConfirmShippingResponse = {
                escrowId: shippedEscrow.id,
                orderId: shippedEscrow.orderId,
                sellerId: shippedEscrow.sellerId,
                status: shippedEscrow.status,
                shippingId: command.shippingId,
                trackingNumber: command.trackingNumber,
                shippedAt: command.shippedAt,
                message: `Package shipped successfully. Tracking: ${command.trackingNumber}`
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmShippingUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ConfirmShippingUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in ConfirmShippingUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    escrowId: command.escrowId,
                    shippingId: command.shippingId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in ConfirmShippingUseCase', error as Error, {
                escrowId: command.escrowId,
                shippingId: command.shippingId
            });
            return Result.failure('An unexpected error occurred while confirming shipping');
        }
    }
}