import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { UploadedFilePayload } from '../types/uploaded-file.type';
import { AgencyService } from '../services/agency.service';
import { UpdateAgencyDto, RegisterAgencyDto } from '../dto/agency.dto';
import {
  AgencyInvitationCodeResponseDto,
  AgencyAttachmentRequestResponseDto,
  CreateAgencyAttachmentRequestDto,
  ListAgencyAttachmentRequestsDto,
  ReviewAgencyAttachmentRequestDto,
} from '../dto/agency-attachment-request.dto';
import { CreateTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';
import { CreateRelayPointDto, UpdateRelayPointDto } from '../dto/relay-point.dto';
import { ReassignAgencyTransporterDto } from '../dto/agency-delivery.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { Agency } from '../database/schema';
import { ActorKycService } from '../services/actor-kyc.service';
import { KycDocumentResponseDto, UploadKycDocumentDto } from '../dto/kyc.dto';

@ApiTags('Agencies')
@ApiBearerAuth('access-token')
@Controller('agencies')
export class AgencyController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly actorKycService: ActorKycService,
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

  @Post('invitations/requests')
  @ApiOperation({
    summary: 'Demander le rattachement d’un acteur via un code d’invitation',
    description:
      "YAGNI: cette premiere version implémente uniquement la demande de rattachement émise par le représentant d’un transporteur ou d’un point relais à partir du code d’invitation de l’agence.",
  })
  @ApiBody({ type: CreateAgencyAttachmentRequestDto })
  @ApiResponse({ status: 201, type: AgencyAttachmentRequestResponseDto })
  async createAttachmentRequest(
    @Body() dto: CreateAgencyAttachmentRequestDto,
    @CurrentUser() user: AuthPayload,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    return this.agencyService.createAttachmentRequest(String(user.id), dto);
  }

  @Get('invitations/requests/mine')
  @ApiOperation({ summary: 'Lister mes demandes de rattachement agence via code' })
  @ApiResponse({ status: 200, type: [AgencyAttachmentRequestResponseDto] })
  async listOwnAttachmentRequests(
    @Query() query: ListAgencyAttachmentRequestsDto,
    @CurrentUser() user: AuthPayload,
  ): Promise<AgencyAttachmentRequestResponseDto[]> {
    return this.agencyService.listOwnAttachmentRequests(String(user.id), query);
  }

  @Post('invitations/requests/:requestId/cancel')
  @ApiOperation({ summary: 'Annuler ma demande de rattachement agence' })
  @ApiResponse({ status: 200, type: AgencyAttachmentRequestResponseDto })
  async cancelAttachmentRequest(
    @Param('requestId') requestId: string,
    @CurrentUser() user: AuthPayload,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    return this.agencyService.cancelOwnAttachmentRequest(requestId, String(user.id));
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

  @Get(':id/deliveries')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Lister les livraisons liées aux acteurs de mon agence',
    description:
      'Retourne une vue package-first des livraisons impliquant les transporteurs et points relais de l’agence.',
  })
  @ApiParam({ name: 'id', description: 'ID de l’agence' })
  @ApiResponse({ status: 200, description: 'Livraisons de l’agence récupérées avec succès' })
  async getAgencyDeliveries(
    @Param('id') id: string,
    @Query('status') statusFilter: 'current' | 'history' | 'all' | undefined,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Getting agency deliveries', { agencyId: id, ownerId, statusFilter });

    const deliveries = await this.agencyService.getAgencyDeliverySummaries(
      id,
      ownerId,
      statusFilter || 'current',
    );

    logger.info('Agency deliveries retrieved', { agencyId: id, count: deliveries.length });
    return deliveries;
  }

  @Put(':id/deliveries/:deliveryId/steps/:stepId/reassign-transporter')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Réaffecter un transporteur sur une étape de livraison de l’agence',
    description:
      'Permet à une agence de réaffecter un transporteur à une étape encore en attente, uniquement vers un transporteur de la même agence.',
  })
  @ApiParam({ name: 'id', description: 'ID de l’agence' })
  @ApiParam({ name: 'deliveryId', description: 'ID de la livraison' })
  @ApiParam({ name: 'stepId', description: 'ID de l’étape à réaffecter' })
  @ApiBody({ type: ReassignAgencyTransporterDto })
  @ApiResponse({ status: 200, description: 'Transporteur réaffecté avec succès' })
  async reassignAgencyTransporter(
    @Param('id') id: string,
    @Param('deliveryId') deliveryId: string,
    @Param('stepId') stepId: string,
    @Body() body: ReassignAgencyTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Reassigning transporter from agency context', {
      agencyId: id,
      deliveryId,
      stepId,
      newTransporterId: body.newTransporterId,
      ownerId,
    });

    const result = await this.agencyService.reassignAgencyDeliveryTransporter(
      id,
      deliveryId,
      stepId,
      body.newTransporterId,
      ownerId,
    );

    logger.info('Agency transporter reassigned successfully', {
      agencyId: id,
      deliveryId,
      stepId,
      newTransporterId: body.newTransporterId,
    });

    return result;
  }

  @Get(':id/transport-tasks')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Lister les transports relay-to-relay a assigner par mon agence',
    description:
      'Retourne les steps RELAY_POINT -> RELAY_POINT dont la route depend de cette agence.',
  })
  async getAgencyTransportTasks(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Getting agency transport tasks', { agencyId: id, ownerId });
    return this.agencyService.getAgencyTransportTasks(id, ownerId);
  }

  @Put(':id/deliveries/:deliveryId/steps/:stepId/assign-transporter')
  @Roles('agency_owner')
  @ApiOperation({
    summary: 'Assigner un transporteur agence a un transport relay-to-relay',
    description:
      'Convertit un step RELAY_POINT -> RELAY_POINT agence en passage via un transporteur de cette agence.',
  })
  @ApiBody({ type: ReassignAgencyTransporterDto })
  async assignAgencyTransporter(
    @Param('id') id: string,
    @Param('deliveryId') deliveryId: string,
    @Param('stepId') stepId: string,
    @Body() body: ReassignAgencyTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
  ) {
    const logger = req.logger || this.logger;
    const ownerId = String(user.id);
    logger.info('Assigning agency transporter', {
      agencyId: id,
      deliveryId,
      stepId,
      newTransporterId: body.newTransporterId,
      ownerId,
    });

    return this.agencyService.reassignAgencyDeliveryTransporter(
      id,
      deliveryId,
      stepId,
      body.newTransporterId,
      ownerId,
    );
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
  @ApiOperation({
    summary: 'Enregistrer une nouvelle agence',
    description: 'Permet à un utilisateur authentifié de créer sa propre agence. Le rôle agency_owner est attribué automatiquement si nécessaire.'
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

  @Get('me/invitation-code')
  @Roles('agency_owner')
  @ApiOperation({ summary: "Obtenir le code d'invitation actif de mon agence" })
  @ApiResponse({ status: 200, type: AgencyInvitationCodeResponseDto })
  async getMyInvitationCode(@CurrentUser() user: AuthPayload): Promise<AgencyInvitationCodeResponseDto> {
    return this.agencyService.getInvitationCode(String(user.id));
  }

  @Post('me/invitation-code/regenerate')
  @Roles('agency_owner')
  @ApiOperation({ summary: "Régénérer le code d'invitation de mon agence" })
  @ApiResponse({ status: 200, type: AgencyInvitationCodeResponseDto })
  async regenerateMyInvitationCode(@CurrentUser() user: AuthPayload): Promise<AgencyInvitationCodeResponseDto> {
    return this.agencyService.regenerateInvitationCode(String(user.id));
  }

  @Get('me/invitations/requests')
  @Roles('agency_owner')
  @ApiOperation({ summary: 'Lister les demandes de rattachement de mon agence' })
  @ApiResponse({ status: 200, type: [AgencyAttachmentRequestResponseDto] })
  async listMyAgencyAttachmentRequests(
    @Query() query: ListAgencyAttachmentRequestsDto,
    @CurrentUser() user: AuthPayload,
  ): Promise<AgencyAttachmentRequestResponseDto[]> {
    return this.agencyService.listAgencyAttachmentRequests(String(user.id), query);
  }

  @Post('me/invitations/requests/:requestId/approve')
  @Roles('agency_owner')
  @ApiOperation({ summary: 'Approuver une demande de rattachement de mon agence' })
  @ApiResponse({ status: 200, type: AgencyAttachmentRequestResponseDto })
  async approveMyAgencyAttachmentRequest(
    @Param('requestId') requestId: string,
    @CurrentUser() user: AuthPayload,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    return this.agencyService.approveAgencyAttachmentRequest(String(user.id), requestId);
  }

  @Post('me/invitations/requests/:requestId/reject')
  @Roles('agency_owner')
  @ApiOperation({ summary: 'Rejeter une demande de rattachement de mon agence' })
  @ApiBody({ type: ReviewAgencyAttachmentRequestDto })
  @ApiResponse({ status: 200, type: AgencyAttachmentRequestResponseDto })
  async rejectMyAgencyAttachmentRequest(
    @Param('requestId') requestId: string,
    @Body() body: ReviewAgencyAttachmentRequestDto,
    @CurrentUser() user: AuthPayload,
  ): Promise<AgencyAttachmentRequestResponseDto> {
    return this.agencyService.rejectAgencyAttachmentRequest(String(user.id), requestId, body);
  }

  @Get('me/kyc-documents')
  @Roles('agency_owner')
  @ApiOperation({ summary: 'Lister les documents KYC de mon agence' })
  @ApiResponse({ status: 200, type: [KycDocumentResponseDto] })
  async listMyKycDocuments(@CurrentUser() user: AuthPayload) {
    const agency = await this.agencyService.findByOwnerId(String(user.id));
    return this.actorKycService.listDocuments('AGENCY', agency.id);
  }

  @Post('me/kyc-documents')
  @Roles('agency_owner')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Uploader un document KYC pour mon agence' })
  @ApiBody({ type: UploadKycDocumentDto })
  @ApiResponse({ status: 201, type: KycDocumentResponseDto })
  async uploadMyKycDocument(
    @Body() body: UploadKycDocumentDto,
    @UploadedFile() file: UploadedFilePayload,
    @CurrentUser() user: AuthPayload,
  ) {
    const agency = await this.agencyService.findByOwnerId(String(user.id));
    return this.actorKycService.uploadDocument('AGENCY', agency.id, body.documentType, file);
  }

  @Get('me/kyc-documents/:documentId/download')
  @Roles('agency_owner')
  @ApiOperation({ summary: 'Télécharger un document KYC de mon agence' })
  async downloadMyKycDocument(
    @Param('documentId') documentId: string,
    @CurrentUser() user: AuthPayload,
    @Res() res: Response,
  ): Promise<void> {
    const agency = await this.agencyService.findByOwnerId(String(user.id));
    const file = await this.actorKycService.getDocumentBinary(documentId, {
      actorType: 'AGENCY',
      actorId: agency.id,
    });

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalFilename)}"`);
    res.send(file.content);
  }
}
