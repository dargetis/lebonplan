import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ValidationPipe,
  UsePipes,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Roles, CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { AgencyPricingService } from '../services/agency-pricing.service';
import { CreateAgencyPricingDto, UpdateAgencyPricingDto } from '../dto/agency-pricing.dto';
import { LoggerService } from '@lebonplan/shared-logging';

@ApiTags('Agency Pricings')
@ApiBearerAuth('access-token')
@Controller('agency-pricings')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class AgencyPricingController {
  constructor(
    private readonly agencyPricingService: AgencyPricingService,
    private readonly logger: LoggerService
  ) {}

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Lister tous les tarifs inter-ville (admin uniquement)' })
  async findAll() {
    return this.agencyPricingService.findAll();
  }

  @Get(':id')
  @Roles('admin', 'agency_owner')
  @ApiOperation({ summary: 'Obtenir un tarif par ID (admin ou agency_owner)' })
  async findById(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting pricing by ID', { pricingId: id, userId, roles: user.roles });
    return this.agencyPricingService.findByIdWithOwnerCheck(id, userId, user.roles || []);
  }

  @Get('agency/:agencyId')
  @Roles('admin', 'agency_owner')
  @ApiOperation({ summary: 'Obtenir les tarifs d\'une agence (admin ou agency_owner de cette agence)' })
  async findByAgency(
    @Param('agencyId') agencyId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting pricings for agency', { agencyId, userId, roles: user.roles });
    return this.agencyPricingService.findByAgencyWithOwnerCheck(agencyId, userId, user.roles || []);
  }

  @Post()
  @Roles('admin', 'agency_owner')
  @ApiOperation({ summary: 'Créer un nouveau tarif inter-ville (admin ou agency_owner)' })
  async create(
    @Body() createDto: CreateAgencyPricingDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Creating agency pricing', { agencyId: createDto.agencyId, userId, roles: user.roles });
    return this.agencyPricingService.createWithOwnerCheck(createDto, userId, user.roles || []);
  }

  @Put(':id')
  @Roles('admin', 'agency_owner')
  @ApiOperation({ summary: 'Mettre à jour un tarif (admin ou agency_owner)' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateAgencyPricingDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Updating agency pricing', { pricingId: id, userId, roles: user.roles });
    return this.agencyPricingService.updateWithOwnerCheck(id, updateDto, userId, user.roles || []);
  }

  @Delete(':id')
  @Roles('admin', 'agency_owner')
  @ApiOperation({ summary: 'Supprimer un tarif (admin ou agency_owner)' })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Deleting agency pricing', { pricingId: id, userId, roles: user.roles });
    await this.agencyPricingService.deleteWithOwnerCheck(id, userId, user.roles || []);
    return { message: 'Agency pricing deleted successfully' };
  }
}
