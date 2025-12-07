import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  ValidationPipe,
  UsePipes,
  Req
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth
} from '@nestjs/swagger';
import { AgencyService } from '../services/agency.service';
import { CreateAgencyDto, UpdateAgencyDto } from '../dto/agency.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { Agency } from '../database/schema';

@ApiTags('Agencies Administration')
@ApiBearerAuth('access-token')
@Controller('admin/agencies')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class AgencyAdminController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly logger: LoggerService
  ) { }

  /**
   * Créer une nouvelle agence (admin uniquement)
   */
  @Post()
  @Roles('admin')
  @ApiOperation({
    summary: 'Créer une nouvelle agence (admin)',
    description: 'Crée une nouvelle agence de transport. Un user ne peut posséder qu\'une seule agence.'
  })
  @ApiResponse({ status: 201, description: 'Agence créée avec succès' })
  @ApiResponse({ status: 409, description: 'L\'utilisateur possède déjà une agence' })
  @ApiBody({ type: CreateAgencyDto })
  async create(
    @Body() createAgencyDto: CreateAgencyDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<Agency> {
    const logger = req.logger || this.logger;
    logger.info('Creating new agency (admin)', { ownerId: createAgencyDto.ownerId, adminId: user.id });

    const agency = await this.agencyService.create(createAgencyDto);

    logger.info('Agency created successfully (admin)', { agencyId: agency.id, name: agency.name });
    return agency;
  }

  /**
   * Récupérer toutes les agences (admin uniquement)
   */
  @Get()
  @Roles('admin')
  @ApiOperation({
    summary: 'Lister toutes les agences (admin)',
    description: 'Récupère la liste complète de toutes les agences pour l\'administration'
  })
  @ApiResponse({ status: 200, description: 'Liste de toutes les agences' })
  async findAll(
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<Agency[]> {
    const logger = req.logger || this.logger;
    logger.info('Getting all agencies (admin)', { adminId: user.id });

    const agencies = await this.agencyService.findAll();

    logger.info('All agencies retrieved (admin)', { count: agencies.length });
    return agencies;
  }

  /**
   * Récupérer une agence par ID (admin)
   */
  @Get(':id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Récupérer une agence par ID (admin)',
    description: 'Récupère les détails d\'une agence spécifique'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiResponse({ status: 200, description: 'Agence récupérée avec succès' })
  @ApiResponse({ status: 404, description: 'Agence introuvable' })
  async findById(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<Agency> {
    const logger = req.logger || this.logger;
    logger.info('Getting agency by ID (admin)', { agencyId: id, adminId: user.id });

    const agency = await this.agencyService.findById(id);

    logger.info('Agency retrieved (admin)', { agencyId: id });
    return agency;
  }

  /**
   * Mettre à jour une agence (admin)
   */
  @Put(':id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Mettre à jour une agence (admin)',
    description: 'Met à jour les informations d\'une agence'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiBody({ type: UpdateAgencyDto })
  @ApiResponse({ status: 200, description: 'Agence mise à jour avec succès' })
  @ApiResponse({ status: 404, description: 'Agence introuvable' })
  async update(
    @Param('id') id: string,
    @Body() updateAgencyDto: UpdateAgencyDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<Agency> {
    const logger = req.logger || this.logger;
    logger.info('Updating agency (admin)', { agencyId: id, adminId: user.id });

    const agency = await this.agencyService.update(id, updateAgencyDto);

    logger.info('Agency updated successfully (admin)', { agencyId: id });
    return agency;
  }

  /**
   * Supprimer une agence (admin uniquement)
   * ⚠️ CASCADE: Supprime aussi les associations et tarifs
   */
  @Delete(':id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Supprimer une agence (admin)',
    description: 'Supprime une agence et toutes ses associations (transporteurs, points relais, tarifs)'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiResponse({ status: 200, description: 'Agence supprimée avec succès' })
  @ApiResponse({ status: 404, description: 'Agence introuvable' })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<{ message: string }> {
    const logger = req.logger || this.logger;
    logger.info('Deleting agency (admin)', { agencyId: id, adminId: user.id });

    await this.agencyService.delete(id);

    logger.info('Agency deleted successfully (admin)', { agencyId: id });
    return { message: `Agence ${id} supprimée avec succès` };
  }
}
