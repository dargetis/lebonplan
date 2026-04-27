import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Req,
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
import type { Response } from 'express';
import { AgencyService } from '../services/agency.service';
import { CreateAgencyDto, UpdateAgencyDto } from '../dto/agency.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { Agency } from '../database/schema';
import { ActorKycService } from '../services/actor-kyc.service';
import { KycStatusDto, RejectActorKycDto, ReviewKycDocumentDto } from '../dto/kyc.dto';

@ApiTags('Agencies Administration')
@ApiBearerAuth('access-token')
@Controller('admin/agencies')
export class AgencyAdminController {
  constructor(
    private readonly agencyService: AgencyService,
    private readonly actorKycService: ActorKycService,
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

    const agency = await this.agencyService.create({ ...createAgencyDto, kycStatus: KycStatusDto.EXEMPT });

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

  @Post(':id/exempt')
  @Roles('admin')
  @ApiOperation({ summary: 'Activer une agence en la passant à exempt' })
  async exempt(@Param('id') id: string) {
    await this.actorKycService.setActorApproved('AGENCY', id);
    return this.agencyService.findById(id);
  }

  @Post(':id/reject')
  @Roles('admin')
  @ApiOperation({ summary: 'Rejeter une agence' })
  async reject(@Param('id') id: string, @Body() body: RejectActorKycDto) {
    await this.actorKycService.setActorRejected('AGENCY', id, body.reason);
    return this.agencyService.findById(id);
  }

  @Post(':id/kyc-documents/:documentId/review')
  @Roles('admin')
  @ApiOperation({ summary: 'Réviser un document KYC d’agence' })
  async reviewDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Body() body: ReviewKycDocumentDto,
    @CurrentUser() user: AuthPayload,
  ) {
    await this.actorKycService.reviewDocument(documentId, body, String(user.id));
    return this.agencyService.findById(id);
  }

  @Get(':id/kyc-documents')
  @Roles('admin')
  @ApiOperation({ summary: 'Lister les documents KYC d’une agence (admin)' })
  async listDocuments(@Param('id') id: string) {
    return this.actorKycService.listDocuments('AGENCY', id);
  }

  @Get(':id/kyc-documents/:documentId/download')
  @Roles('admin')
  @ApiOperation({ summary: 'Télécharger un document KYC d’agence (admin)' })
  async downloadDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.actorKycService.getDocumentBinary(documentId, {
      actorType: 'AGENCY',
      actorId: id,
    });

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalFilename)}"`);
    res.send(file.content);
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
