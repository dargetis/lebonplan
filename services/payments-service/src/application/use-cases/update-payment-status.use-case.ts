import { Injectable } from '@nestjs/common';
import { PaymentRepository } from '../../repositories/payment.repository';
import { LoggerService } from '@lebonplan/shared-logging';

export interface UpdatePaymentStatusCommand {
  paymentId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  comment?: string;
  externalPaymentId?: string;
}

export interface UpdatePaymentStatusResponse {
  id: string;
  reference: string;
  status: string;
  updatedAt: Date;
}

@Injectable()
export class UpdatePaymentStatusUseCase {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly logger: LoggerService
  ) { }

  async execute(
    command: UpdatePaymentStatusCommand,
    requestLogger?: LoggerService
  ): Promise<UpdatePaymentStatusResponse> {
    const logger = requestLogger || this.logger;

    logger.info('Updating payment status (admin)', {
      paymentId: command.paymentId,
      newStatus: command.status,
    });

    // Récupérer le paiement actuel pour vérifier qu'il existe
    const payment = await this.paymentRepository.findById(command.paymentId);

    if (!payment) {
      logger.warn('Payment not found for status update', {
        paymentId: command.paymentId,
      });
      throw new Error('Payment not found');
    }

    // Préparer les données de mise à jour
    const updateData: {
      status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
      description?: string;
      externalPaymentId?: string;
    } = {
      status: command.status,
    };

    // Si un commentaire est fourni, l'ajouter à la description
    // Si une description existe déjà, on append le commentaire
    if (command.comment) {
      const existingDescription = payment.description || '';
      const commentWithTimestamp = `[${new Date().toISOString()}] ${command.comment}`;
      updateData.description = existingDescription
        ? `${existingDescription}\n${commentWithTimestamp}`
        : commentWithTimestamp;
    }

    // Si un externalPaymentId est fourni, le mettre à jour
    if (command.externalPaymentId) {
      updateData.externalPaymentId = command.externalPaymentId;
    }

    // Mettre à jour le paiement avec tous les champs nécessaires
    const updatedPayment = await this.paymentRepository.update(
      command.paymentId,
      updateData
    );

    logger.info('Payment status updated successfully (admin)', {
      paymentId: command.paymentId,
      oldStatus: payment.status,
      newStatus: command.status,
    });

    return {
      id: updatedPayment.id,
      reference: updatedPayment.reference,
      status: updatedPayment.status,
      updatedAt: updatedPayment.updatedAt,
    };
  }
}
