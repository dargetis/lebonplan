import {
  Controller,
  Get,
  Req
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { Roles, CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { AgencyPricingService } from '../services/agency-pricing.service';
import { LoggerService } from '@lebonplan/shared-logging';

@ApiTags('Agency Pricings Administration')
@ApiBearerAuth('access-token')
@Controller('admin/agency-pricings')
export class AgencyPricingAdminController {
  constructor(
    private readonly agencyPricingService: AgencyPricingService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Lister tous les tarifs inter-ville (admin uniquement)' })
  @ApiResponse({ status: 200, description: 'Liste de tous les tarifs' })
  async findAll(
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Getting all agency pricings (admin)', { adminId: user.id });
    return this.agencyPricingService.findAll();
  }
}
