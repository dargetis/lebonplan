import { Controller, Get, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { GetPaymentsUseCase, GetPaymentsQuery, GetPaymentsResponse } from '../application/use-cases/get-payments.use-case';

@Controller('payments')
@ApiTags('Payments')
export class PaymentsController {
  constructor(
    private readonly logger: LoggerService
  ) { }
}
