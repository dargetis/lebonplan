import { Controller, Post, Body, HttpStatus, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { CreatePaymentRequestUseCase } from '../application/use-cases/create-payment-request.use-case';
import { CreatePaymentRequestDto, PaymentRequestResponseDto } from '../application/dto/payment-request.dto';

@Controller('payment-requests')
@ApiTags('Payment Requests')
@Public()
// @ApiBearerAuth('access-token') // Temporarily disabled for testing
export class PaymentRequestsController {
  constructor(
    private readonly createPaymentRequestUseCase: CreatePaymentRequestUseCase,
    private readonly logger: LoggerService
  ) { }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Créer une demande de paiement mobile',
    description: 'Détecte automatiquement l\'opérateur (Orange Money ou MTN MoMo) et crée une demande de paiement via Y-Note'
  })
  @ApiResponse({
    status: 201,
    description: 'Demande de paiement créée avec succès',
    type: PaymentRequestResponseDto,
    schema: {
      example: {
        paymentId: '123e4567-e89b-12d3-a456-426614174000',
        paymentUrl: 'https://ynote.cm/pay/abc123def456',
        operator: 'orange_money',
        expiresAt: '2024-12-31T15:15:00.000Z'
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Données de requête invalides',
    schema: {
      example: {
        statusCode: 400,
        message: 'Invalid Cameroonian phone number format',
        error: 'Bad Request'
      }
    }
  })
  @ApiResponse({
    status: 409,
    description: 'Une demande de paiement existe déjà pour cette commande',
    schema: {
      example: {
        statusCode: 409,
        message: 'Payment request already exists for this order',
        error: 'Conflict'
      }
    }
  })
  @ApiResponse({
    status: 422,
    description: 'Erreur métier Y-Note (ex: solde insuffisant, compte invalide, etc.)',
    schema: {
      example: {
        statusCode: 422,
        message: 'Le solde du compte du payeur est insuffisant',
        error: 'Unprocessable Entity'
      }
    }
  })
  @ApiResponse({
    status: 503,
    description: 'Service indisponible (opérateur désactivé ou API Y-Note inaccessible)',
    schema: {
      example: {
        statusCode: 503,
        message: 'Payment provider orange_money is currently unavailable',
        error: 'Service Unavailable'
      }
    }
  })
  async createPaymentRequest(
    @Body() createPaymentRequestDto: CreatePaymentRequestDto
  ): Promise<PaymentRequestResponseDto> {
    this.logger.info('Received payment request', {
      orderId: createPaymentRequestDto.orderId,
      amount: createPaymentRequestDto.amount,
      phoneNumber: createPaymentRequestDto.phoneNumber,
      userId: createPaymentRequestDto.userId,
      endpoint: 'POST /payment-requests'
    });

    const result = await this.createPaymentRequestUseCase.execute({
      userId: createPaymentRequestDto.userId,
      orderId: createPaymentRequestDto.orderId,
      amount: createPaymentRequestDto.amount,
      phoneNumber: createPaymentRequestDto.phoneNumber,
      paymentMethod: createPaymentRequestDto.paymentMethod
    }, this.logger);

    this.logger.info('Payment request created successfully', {
      paymentId: result.paymentId,
      operator: result.operator,
      orderId: createPaymentRequestDto.orderId,
      endpoint: 'POST /payment-requests'
    });

    return result;
  }
}