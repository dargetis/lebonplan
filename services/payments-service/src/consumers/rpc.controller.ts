import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import { CreatePaymentRequestUseCase } from '../application/use-cases/create-payment-request.use-case';
import { PricingVersionService } from '../application/services/pricing-version.service';
import { PaymentMethod } from '../domain/enums/payment-method.enum';
import {
  PricingResolveManyDto,
  PricingResolveManyResponseDto,
} from '../application/dto/pricing-version.dto';

type CreatePaymentRequestPayload = {
  userId: string;
  orderId: string;
  amount: number;
  phoneNumber?: string;
  paymentMethod?: PaymentMethod;
  walletAmountToApplyInCents?: number;
  correlationId?: string;
};

@Controller()
export class PaymentsRpcController {
  constructor(
    private readonly createPaymentRequestUseCase: CreatePaymentRequestUseCase,
    private readonly pricingVersionService: PricingVersionService,
  ) {}

  @MessagePattern(KAFKA_RPC_PATTERNS['payments-service'].CREATE_PAYMENT_REQUEST)
  async createPaymentRequest(@Payload() payload: CreatePaymentRequestPayload) {
    return this.createPaymentRequestUseCase.execute(payload);
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['payments-service'].RESOLVE_PRICING)
  async resolvePricing(
    @Payload() payload: PricingResolveManyDto,
  ): Promise<PricingResolveManyResponseDto> {
    return this.pricingVersionService.resolveMany(payload, false);
  }
}
