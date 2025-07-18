import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import { Result } from '../../../common/result';
import { ClearCartCommand } from './clear-cart.command';
import { CartRepository } from '../../../ports/cart.repository';
import { CART_REPOSITORY } from '../../../common/injection-tokens';

export interface ClearCartResponse {
    message: string;
    cartId?: string;
}

@Injectable()
export class ClearCartUseCase {
    constructor(
        @Inject(CART_REPOSITORY) private readonly cartRepository: CartRepository,
        private readonly logger: LoggerService
    ) { }

    async execute(command: ClearCartCommand, requestLogger?: LoggerService): Promise<Result<ClearCartResponse>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('ClearCartUseCase', {
            buyerId: command.buyerId
        });

        try {
            // Clear all items from the buyer's cart
            await this.cartRepository.clearCartByBuyerId(command.buyerId);

            const response: ClearCartResponse = {
                message: 'Cart cleared successfully'
            };

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ClearCartUseCase', true, duration, response);

            return Result.success(response);

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('ClearCartUseCase', false, duration);

            logger.error('Unexpected error in ClearCartUseCase', error as Error);
            return Result.failure('An unexpected error occurred while clearing cart');
        }
    }
}