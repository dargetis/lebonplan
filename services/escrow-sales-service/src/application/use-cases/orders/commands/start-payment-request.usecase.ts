import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import {
    TransportedHttpSnapshot,
    TransportedResult,
    appendTransportTrace,
    createTransportSnapshot,
} from '@lebonplan/shared-http';

import { DomainError } from '../../../../domain/errors/domain.error';
import { Result } from '../../../common/result';
import { StartPaymentRequestCommand } from './start-payment-request.command';
import { OrderRepository } from '../../../ports/order.repository';
import { PaymentService } from '../../../ports/payment.service';

import { ORDER_REPOSITORY, PAYMENT_SERVICE } from '../../../common/injection-tokens';

export interface StartPaymentRequestResponse {
    orderId: string;
    paymentRequestId: string;
    paymentUrl?: string; // null si USSD
    provider: string;
    instructions: string;
    totalAmount: number;
    totalAmountInFCFA: number;
    status: string;
    expiresAt: Date;
    walletOnly?: boolean;
    walletAmountAppliedInCents?: number;
    remainingAmountInCents?: number;
}

export interface StartPaymentRequestSuccessPayload {
    ok: true;
    data: StartPaymentRequestResponse;
    trace: TransportedHttpSnapshot[];
}

export type StartPaymentRequestFailurePayload = Extract<TransportedResult<never>, { ok: false }>;

@Injectable()
export class StartPaymentRequestUseCase {
    constructor(
        @Inject(ORDER_REPOSITORY) private readonly orderRepository: OrderRepository,
        @Inject(PAYMENT_SERVICE) private readonly paymentService: PaymentService,
        private readonly logger: LoggerService,
        private readonly kafkaProducer: KafkaProducerService
    ) { }

    async execute(
        command: StartPaymentRequestCommand,
        requestLogger?: LoggerService,
    ): Promise<Result<StartPaymentRequestSuccessPayload, StartPaymentRequestFailurePayload | string>> {
        const logger = requestLogger || this.logger;
        const startTime = Date.now();

        logger.logUseCaseStart('StartPaymentRequestUseCase', {
            orderId: command.orderId,
            buyerId: command.buyerId
        });

        try {
            // 1. Récupérer la commande
            const order = await this.orderRepository.findById(command.orderId);

            if (!order) {
                logger.warn('Order not found for payment request', {
                    orderId: command.orderId,
                    buyerId: command.buyerId
                });
                return Result.failure('Order not found');
            }

            // 2. Vérifier l'autorisation
            if (order.buyerId !== command.buyerId) {
                logger.warn('User not authorized to start payment for this order', {
                    orderId: command.orderId,
                    buyerId: command.buyerId,
                    orderBuyerId: order.buyerId
                });
                return Result.failure('Not authorized to start payment for this order');
            }

            // 3. Vérifier l'état de la commande
            if (!order.isPending) {
                logger.warn('Cannot start payment for non-pending order', {
                    orderId: command.orderId,
                    status: order.status
                });
                return Result.failure(`Cannot start payment for order with status: ${order.status}`);
            }

            // 3.b. Borner le montant wallet demandé à [0, total commande].
            const requestedWalletAmount = Math.max(
                0,
                Math.floor(command.walletAmountToApplyInCents ?? 0),
            );
            const walletAmountToApply = Math.min(requestedWalletAmount, order.totalAmount);

            // 4. Appel SYNCHRONE vers Payment Service
            // Le solde wallet réel est validé de façon autoritative par payments-service.
            const paymentResponse = await this.paymentService.createPaymentRequest({
                orderId: order.id,
                buyerId: order.buyerId,
                amount: order.totalAmount,
                buyerEmail: order.buyerEmail,
                buyerPhone: order.buyerPhone,
                paymentPhone: command.paymentPhone,
                paymentMethod: command.paymentMethod,
                walletAmountToApplyInCents: walletAmountToApply,
                description: `Payment for order ${order.id} - ${order.totalItems} items from ${order.uniqueSellers.length} seller(s)`,
                metadata: {
                    orderItems: order.items.length,
                    uniqueSellers: order.uniqueSellers,
                    sellerAmounts: Object.fromEntries(order.totalAmountBySeller)
                }
            });

            if (!paymentResponse.ok) {
                const relaySnapshot = this.createEscrowSnapshot(
                    paymentResponse.error.statusCode,
                    paymentResponse.error.body,
                    'escrow.start-payment.relay-payment-error',
                    logger.getCorrelationId(),
                );

                return Result.failure({
                    ...paymentResponse,
                    trace: appendTransportTrace(paymentResponse.trace, relaySnapshot),
                });
            }

            // 5. Mettre à jour le statut de la commande
            const updatedOrder = order.requestPayment();
            await this.orderRepository.update(updatedOrder);

            // 6. Publier événement de tracking (optionnel)
            await this.publishPaymentRequestedEvent(updatedOrder, paymentResponse.data, logger);

            // 7. Préparer la réponse IMMÉDIATE
            const response: StartPaymentRequestResponse = {
                orderId: order.id,
                paymentRequestId: paymentResponse.data.paymentRequestId,
                paymentUrl: paymentResponse.data.paymentUrl,
                provider: paymentResponse.data.provider,
                instructions: paymentResponse.data.instructions,
                totalAmount: order.totalAmount,
                totalAmountInFCFA: order.totalAmountInFCFA,
                status: updatedOrder.status,
                expiresAt: paymentResponse.data.expiresAt,
                walletOnly: paymentResponse.data.walletOnly,
                walletAmountAppliedInCents: paymentResponse.data.walletAmountAppliedInCents,
                remainingAmountInCents: paymentResponse.data.remainingAmountInCents,
            };

            const trace = appendTransportTrace(
                paymentResponse.trace,
                this.createEscrowSnapshot(
                    200,
                    response,
                    'escrow.start-payment.http-success',
                    logger.getCorrelationId(),
                ),
            );

            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('StartPaymentRequestUseCase', true, duration, response);

            return Result.success({
                ok: true,
                data: response,
                trace,
            });

        } catch (error) {
            const duration = Date.now() - startTime;
            logger.logUseCaseEnd('StartPaymentRequestUseCase', false, duration);

            if (error instanceof DomainError) {
                logger.warn(`Domain error in StartPaymentRequestUseCase: ${error.message}`, {
                    errorType: error.constructor.name,
                    orderId: command.orderId,
                    buyerId: command.buyerId
                });
                return Result.failure(error.message);
            }

            logger.error('Unexpected error in StartPaymentRequestUseCase', error as Error);
            // Transmettre l'erreur concrète du service payments
            return Result.failure(error.message || 'An unexpected error occurred while starting payment request');
        }
    }

    private async publishPaymentRequestedEvent(
        order: any,
        paymentResponse: any,
        logger: LoggerService
    ): Promise<void> {
        try {
            const payload = {
                orderId: order.id,
                buyerId: order.buyerId,
                paymentRequestId: paymentResponse.paymentRequestId,
                amount: order.totalAmount,
                status: order.status,
                provider: paymentResponse.provider,
                expiresAt: paymentResponse.expiresAt,
                uniqueSellers: order.uniqueSellers
            };

            await this.kafkaProducer.sendPaymentInitiated(payload, logger.getCorrelationId());

            logger.info('Payment requested event published for tracking', {
                orderId: order.id,
                paymentRequestId: paymentResponse.paymentRequestId,
                topic: 'escrow.payment.initiated'
            });
        } catch (error) {
            // Ne pas faire échouer le use case si l'événement Kafka échoue
            logger.error('Failed to publish payment requested tracking event', error as Error, {
                orderId: order.id,
                paymentRequestId: paymentResponse.paymentRequestId
            });
        }
    }

    private createEscrowSnapshot(
        statusCode: number,
        body: unknown,
        operation: string,
        correlationId?: string,
    ): TransportedHttpSnapshot {
        return createTransportSnapshot({
            statusCode,
            body,
            correlationId,
            node: {
                system: 'lebonplan',
                component: 'escrow-sales-service',
                role: 'service',
                operation,
                transport: 'internal',
            },
        });
    }
}
