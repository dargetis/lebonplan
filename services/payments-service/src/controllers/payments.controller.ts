import {
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthPayload, CurrentUser, Roles } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { PaymentRepository } from '../repositories/payment.repository';
import { PaymentStatusCheckScheduler } from '../application/services/payment-status-check.scheduler';

interface CheckPaymentStatusResponse {
  orderId: string;
  paymentId: string | null;
  status: string;
  resolved: boolean;
}

@Controller('payments')
@ApiTags('Payments')
@ApiBearerAuth('access-token')
export class PaymentsController {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly statusChecker: PaymentStatusCheckScheduler,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Vérification instantanée du statut d'un paiement, déclenchée par le frontend
   * pendant l'attente de confirmation Mobile Money. Interroge immédiatement le
   * provider (Orange/MTN) au lieu d'attendre le scheduler périodique ou le webhook.
   *
   * Réservé à l'acheteur propriétaire de la commande.
   */
  @Post(':orderId/check-status')
  @Roles('user')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Vérifie immédiatement le statut du paiement d'une commande" })
  @ApiParam({ name: 'orderId', description: 'Identifiant de la commande' })
  @ApiResponse({ status: 200, description: 'Statut du paiement (éventuellement résolu)' })
  async checkStatus(
    @CurrentUser() user: AuthPayload,
    @Param('orderId') orderId: string,
  ): Promise<CheckPaymentStatusResponse> {
    const userId = String(user.id);
    const payment = await this.paymentRepository.findByOrderId(orderId);

    if (!payment) {
      return { orderId, paymentId: null, status: 'not_found', resolved: false };
    }

    if (String(payment.userId) !== userId) {
      throw new ForbiddenException('Not authorized to check this payment');
    }

    const terminalStatuses = ['completed', 'failed', 'cancelled'];
    if (terminalStatuses.includes(payment.status)) {
      return { orderId, paymentId: payment.id, status: payment.status, resolved: true };
    }

    try {
      await this.statusChecker.resolvePaymentNow(payment);
    } catch (error) {
      // Une erreur de check provider ne doit pas faire échouer la requête : le
      // scheduler périodique reste le filet de sécurité.
      this.logger.warn('On-demand payment status check failed', {
        orderId,
        paymentId: payment.id,
        errorMessage: error instanceof Error ? error.message : String(error),
      });
      return { orderId, paymentId: payment.id, status: payment.status, resolved: false };
    }

    const refreshed = await this.paymentRepository.findById(payment.id);
    const status = refreshed?.status ?? payment.status;
    return {
      orderId,
      paymentId: payment.id,
      status,
      resolved: terminalStatuses.includes(status),
    };
  }
}
