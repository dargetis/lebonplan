import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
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
import { CreateAgencyDto, UpdateAgencyDto, RegisterAgencyDto } from '../dto/agency.dto';
import { CreateTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';
import { CreateRelayPointDto, UpdateRelayPointDto } from '../dto/relay-point.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Public, Roles } from '@lebonplan/shared-auth';
import { Agency } from '../database/schema';

@ApiTags('Agencies')
@ApiBearerAuth('access-token')
@Controller('agencies')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class AgencyController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly logger: LoggerService
  ) { }

  /**
   * Récupérer l'agence de l'utilisateur connecté (agency_owner)
   */
  @Get('me')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Récupérer mon agence (agency_owner)',
    description: 'Récupère l\'agence dont l\'utilisateur connecté est propriétaire'
  })
  @ApiResponse({ status: 200, description: 'Agence récupérée avec succès' })
  @ApiResponse({ status: 404, description: 'Aucune agence trouvée pour cet utilisateur' })
  async getMyAgency(
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<Agency> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting agency for owner', { ownerId: userId });

    const agency = await this.agencyService.findByOwnerId(userId);

    logger.info('Agency retrieved for owner', { agencyId: agency.id, ownerId: userId });
    return agency;
  }

  @Get('internal/by-owner/:ownerId')
  @Public()
  @ApiOperation({
    summary: 'Resolve agency by owner ID for internal services',
    description: 'Retourne l’agence liée à un ownerId sans exiger le contexte utilisateur courant.',
  })
  @ApiResponse({ status: 200, description: 'Agence résolue ou null' })
  async getAgencyByOwnerId(@Param('ownerId') ownerId: string) {
    const agency = await this.agencyService.findOptionalByOwnerId(ownerId);
    return agency ? { id: agency.id, ownerId: agency.ownerId } : { id: null, ownerId };
  }

  @Get('internal/by-relay-point/:relayPointId')
  @Public()
  @ApiOperation({
    summary: 'Resolve agency by relay point ID for internal services',
    description: 'Retourne l’identifiant agence lié à un point relais.',
  })
  @ApiResponse({ status: 200, description: 'Association agence/point relais résolue ou null' })
  async getAgencyByRelayPointId(@Param('relayPointId') relayPointId: string) {
    const agencyId = await this.agencyService.findAgencyIdByRelayPointId(relayPointId);
    return { agencyId, relayPointId };
  }

  @Get('internal/by-transporter/:transporterId')
  @Public()
  @ApiOperation({
    summary: 'Resolve agency by transporter ID for internal services',
    description: 'Retourne l’identifiant agence lié à un transporteur.',
  })
  @ApiResponse({ status: 200, description: 'Association agence/transporteur résolue ou null' })
  async getAgencyByTransporterId(@Param('transporterId') transporterId: string) {
    const agencyId = await this.agencyService.findAgencyIdByTransporterId(transporterId);
    return { agencyId, transporterId };
  }

  /**
   * Mettre à jour mon agence (agency_owner)
   */
  @Put('me/update')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Mettre à jour mon agence (agency_owner)',
    description: 'Met à jour les informations de l\'agence dont l\'utilisateur est propriétaire'
  })
  @ApiBody({ type: UpdateAgencyDto })
  @ApiResponse({ status: 200, description: 'Agence mise à jour avec succès' })
  @ApiResponse({ status: 404, description: 'Aucune agence trouvée pour cet utilisateur' })
  async updateMyAgency(
    @Body() updateAgencyDto: UpdateAgencyDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<Agency> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Updating own agency', { ownerId: userId });

    // Récupérer l'agence du user
    const myAgency = await this.agencyService.findByOwnerId(userId);

    // Mettre à jour
    const agency = await this.agencyService.update(myAgency.id, updateAgencyDto);

    logger.info('Own agency updated successfully', { agencyId: agency.id, ownerId: userId });
    return agency;
  }

  /**
   * Créer un transporteur et l'ajouter à une agence (agency_owner uniquement)
   */
  @Post(':id/transporters')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Créer un transporteur et l\'ajouter à une agence',
    description: 'Crée un nouveau transporteur et l\'associe directement à l\'agence.'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiBody({ type: CreateTransporterDto })
  @ApiResponse({ status: 201, description: 'Transporteur créé et ajouté avec succès' })
  @ApiResponse({ status: 409, description: 'Le transporteur appartient déjà à une agence' })
  async createTransporter(
    @Param('id') id: string,
    @Body() dto: CreateTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Creating and adding transporter to agency', { agencyId: id, userId: user.id });

    const transporter = await this.agencyService.createAndAddTransporter(id, dto, ownerId);

    logger.info('Transporter created and added to agency successfully', { agencyId: id, transporterId: transporter.id });
    return transporter;
  }

  /**
   * Mettre à jour un transporteur d'une agence (agency_owner uniquement)
   */
  @Put(':id/transporters/:transporterId')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Mettre à jour un transporteur d\'une agence',
    description: 'Met à jour les informations d\'un transporteur appartenant à l\'agence.'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiParam({ name: 'transporterId', description: 'ID du transporteur' })
  @ApiBody({ type: UpdateTransporterDto })
  @ApiResponse({ status: 200, description: 'Transporteur mis à jour avec succès' })
  @ApiResponse({ status: 404, description: 'Transporteur non trouvé ou n\'appartient pas à l\'agence' })
  async updateTransporter(
    @Param('id') id: string,
    @Param('transporterId') transporterId: string,
    @Body() dto: UpdateTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Updating transporter', { agencyId: id, transporterId, userId: user.id });

    const transporter = await this.agencyService.updateTransporter(id, transporterId, dto, ownerId);

    logger.info('Transporter updated successfully', { agencyId: id, transporterId });
    return transporter;
  }

  /**
   * Supprimer un transporteur d'une agence (agency_owner uniquement)
   */
  @Delete(':id/transporters/:transporterId')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Supprimer un transporteur d\'une agence',
    description: 'Supprime un transporteur et le dissocie de l\'agence.'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiParam({ name: 'transporterId', description: 'ID du transporteur' })
  @ApiResponse({ status: 200, description: 'Transporteur supprimé avec succès' })
  async deleteTransporter(
    @Param('id') id: string,
    @Param('transporterId') transporterId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<{ message: string }> {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Deleting transporter from agency', { agencyId: id, transporterId, userId: user.id });

    await this.agencyService.deleteAndRemoveTransporter(id, transporterId, ownerId);

    logger.info('Transporter deleted from agency successfully', { agencyId: id, transporterId });
    return { message: `Transporteur ${transporterId} supprimé de l'agence ${id}` };
  }

  /**
   * Lister les transporteurs d'une agence (agency_owner uniquement)
   */
  @Get(':id/transporters')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Lister les transporteurs d\'une agence',
    description: 'Récupère la liste complète des transporteurs associés à une agence'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiResponse({ status: 200, description: 'Liste des transporteurs', type: [Object] })
  async getTransporters(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Getting transporters for agency', { agencyId: id, userId: user.id });

    const transporters = await this.agencyService.getTransportersWithDetails(id, ownerId);

    logger.info('Transporters retrieved for agency', { agencyId: id, count: transporters.length });
    return transporters || [];
  }

  /**
   * Créer un point relais et l'ajouter à une agence (agency_owner uniquement)
   */
  @Post(':id/relay-points')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Créer un point relais et l\'ajouter à une agence',
    description: 'Crée un nouveau point relais et l\'associe directement à l\'agence.'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiBody({ type: CreateRelayPointDto })
  @ApiResponse({ status: 201, description: 'Point relais créé et ajouté avec succès' })
  @ApiResponse({ status: 409, description: 'Le point relais appartient déjà à une agence' })
  async createRelayPoint(
    @Param('id') id: string,
    @Body() dto: CreateRelayPointDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Creating and adding relay point to agency', { agencyId: id, userId: user.id });

    const relayPoint = await this.agencyService.createAndAddRelayPoint(id, dto, ownerId);

    logger.info('Relay point created and added to agency successfully', { agencyId: id, relayPointId: relayPoint.id });
    return relayPoint;
  }

  /**
   * Mettre à jour un point relais d'une agence (agency_owner uniquement)
   */
  @Put(':id/relay-points/:relayPointId')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Mettre à jour un point relais d\'une agence',
    description: 'Met à jour les informations d\'un point relais appartenant à l\'agence.'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiParam({ name: 'relayPointId', description: 'ID du point relais' })
  @ApiBody({ type: UpdateRelayPointDto })
  @ApiResponse({ status: 200, description: 'Point relais mis à jour avec succès' })
  @ApiResponse({ status: 404, description: 'Point relais non trouvé ou n\'appartient pas à l\'agence' })
  async updateRelayPoint(
    @Param('id') id: string,
    @Param('relayPointId') relayPointId: string,
    @Body() dto: UpdateRelayPointDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Updating relay point', { agencyId: id, relayPointId, userId: user.id });

    const relayPoint = await this.agencyService.updateRelayPoint(id, relayPointId, dto, ownerId);

    logger.info('Relay point updated successfully', { agencyId: id, relayPointId });
    return relayPoint;
  }

  /**
   * Supprimer un point relais d'une agence (agency_owner uniquement)
   */
  @Delete(':id/relay-points/:relayPointId')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Supprimer un point relais d\'une agence',
    description: 'Supprime un point relais et le dissocie de l\'agence.'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiParam({ name: 'relayPointId', description: 'ID du point relais' })
  @ApiResponse({ status: 200, description: 'Point relais supprimé avec succès' })
  async deleteRelayPoint(
    @Param('id') id: string,
    @Param('relayPointId') relayPointId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<{ message: string }> {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Deleting relay point from agency', { agencyId: id, relayPointId, userId: user.id });

    await this.agencyService.deleteAndRemoveRelayPoint(id, relayPointId, ownerId);

    logger.info('Relay point deleted from agency successfully', { agencyId: id, relayPointId });
    return { message: `Point relais ${relayPointId} supprimé de l'agence ${id}` };
  }

  /**
   * Lister les points relais d'une agence (agency_owner uniquement).
   * Optionnel: q (recherche sur le nom), limit (nombre max, défaut 20 pour search).
   */
  @Get(':id/relay-points')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Lister / rechercher les points relais d\'une agence',
    description: 'Récupère les points relais associés à une agence. Paramètres optionnels: q (recherche par nom), limit (max résultats).'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'agence' })
  @ApiResponse({ status: 200, description: 'Liste des points relais', type: [Object] })
  async getRelayPoints(
    @Param('id') id: string,
    @Query('q') q: string | undefined,
    @Query('limit') limit: number | undefined,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Getting relay points for agency', { agencyId: id, userId: user.id, q, limit });

    const relayPoints = await this.agencyService.getRelayPointsWithDetails(id, ownerId, { q, limit });

    logger.info('Relay points retrieved for agency', { agencyId: id, count: relayPoints.length });
    return relayPoints || [];
  }

  /**
   * Enregistrer une nouvelle agence (agency_owner uniquement)
   * L'utilisateur connecté devient automatiquement le propriétaire
   */
  @Post('register')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Enregistrer une nouvelle agence (agency_owner)',
    description: 'Permet à un utilisateur avec le rôle agency_owner de créer sa propre agence. Un agency_owner ne peut créer qu\'une seule agence.'
  })
  @ApiBody({ type: RegisterAgencyDto })
  @ApiResponse({ status: 201, description: 'Agence créée avec succès' })
  @ApiResponse({ status: 409, description: 'L\'utilisateur possède déjà une agence' })
  async register(
    @Body() dto: RegisterAgencyDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<Agency> {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);

    logger.info('Registering new agency', { ownerId, agencyData: dto });

    const agency = await this.agencyService.register(ownerId, dto);

    logger.info('Agency registered successfully', { agencyId: agency.id, ownerId, name: agency.name });
    return agency;
  }
}
