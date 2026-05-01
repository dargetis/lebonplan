import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse } from '@nestjs/swagger';
import { Roles, CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import type { Response } from 'express';
import { TransporterService } from '../services/transporter.service';
import { CreateTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { ActorKycService } from '../services/actor-kyc.service';
import { KycDocumentResponseDto, RejectActorKycDto, ReviewKycDocumentDto } from '../dto/kyc.dto';
import { UserRoleSyncService } from '../services/user-role-sync.service';

@ApiTags('Transporters Administration')
@ApiBearerAuth('access-token')
@Controller('admin/transporters')
export class TransporterAdminController {
  constructor(
    private readonly transporterService: TransporterService,
    private readonly actorKycService: ActorKycService,
    private readonly userRoleSyncService: UserRoleSyncService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Lister tous les transporteurs (admin uniquement)' })
  @ApiResponse({ status: 200, description: 'Liste de tous les transporteurs' })
  async findAll(
    @Query('kycStatus') kycStatus: 'pending' | 'approved' | 'rejected' | 'exempt' | undefined,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Getting all transporters (admin)', { adminId: user.id, kycStatus });
    return this.transporterService.findAll(kycStatus);
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Obtenir un transporteur par ID (admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du transporteur' })
  @ApiResponse({ status: 200, description: 'Transporteur récupéré avec succès' })
  @ApiResponse({ status: 404, description: 'Transporteur introuvable' })
  async findById(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Getting transporter by ID (admin)', { transporterId: id, adminId: user.id });
    return this.transporterService.findById(id);
  }

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Créer un nouveau transporteur (admin uniquement)' })
  @ApiResponse({ status: 201, description: 'Transporteur créé avec succès' })
  async create(
    @Body() createDto: CreateTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Creating transporter (admin)', { adminId: user.id, createDto });
    const transporter = await this.transporterService.create(createDto);
    await this.userRoleSyncService.ensureRole(transporter.representantId, 'transporter');
    return transporter;
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Mettre à jour un transporteur (admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du transporteur' })
  @ApiResponse({ status: 200, description: 'Transporteur mis à jour avec succès' })
  @ApiResponse({ status: 404, description: 'Transporteur introuvable' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateTransporterDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Updating transporter (admin)', { transporterId: id, adminId: user.id });
    const transporter = await this.transporterService.update(id, updateDto);
    await this.userRoleSyncService.ensureRole(transporter.representantId, 'transporter');
    return transporter;
  }

  @Post(':id/approve')
  @Roles('admin')
  @ApiOperation({ summary: 'Valider le KYC d’un transporteur' })
  async approve(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
  ) {
    await this.actorKycService.setActorApproved('TRANSPORTER', id);
    return this.transporterService.findById(id);
  }

  @Post(':id/reject')
  @Roles('admin')
  @ApiOperation({ summary: 'Rejeter le KYC d’un transporteur' })
  async reject(
    @Param('id') id: string,
    @Body() body: RejectActorKycDto,
    @CurrentUser() user: AuthPayload,
  ) {
    await this.actorKycService.setActorRejected('TRANSPORTER', id, body.reason);
    return this.transporterService.findById(id);
  }

  @Get(':id/kyc-documents')
  @Roles('admin')
  @ApiOperation({ summary: 'Lister les documents KYC d’un transporteur (admin)' })
  @ApiResponse({ status: 200, type: [KycDocumentResponseDto] })
  async listDocuments(@Param('id') id: string) {
    return this.actorKycService.listDocuments('TRANSPORTER', id);
  }

  @Post(':id/kyc-documents/:documentId/review')
  @Roles('admin')
  @ApiOperation({ summary: 'Réviser un document KYC de transporteur' })
  async reviewDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Body() body: ReviewKycDocumentDto,
    @CurrentUser() user: AuthPayload,
  ) {
    await this.actorKycService.reviewDocument(documentId, body, String(user.id));
    return this.transporterService.findById(id);
  }

  @Get(':id/kyc-documents/:documentId/download')
  @Roles('admin')
  @ApiOperation({ summary: 'Télécharger un document KYC de transporteur (admin)' })
  async downloadDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.actorKycService.getDocumentBinary(documentId, {
      actorType: 'TRANSPORTER',
      actorId: id,
    });

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalFilename)}"`);
    res.send(file.content);
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Supprimer un transporteur (admin uniquement)' })
  @ApiParam({ name: 'id', description: 'ID du transporteur' })
  @ApiResponse({ status: 200, description: 'Transporteur supprimé avec succès' })
  @ApiResponse({ status: 404, description: 'Transporteur introuvable' })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ) {
    const logger = req.logger || this.logger;
    logger.info('Deleting transporter (admin)', { transporterId: id, adminId: user.id });
    await this.transporterService.delete(id);
    return { message: 'Transporter deleted successfully' };
  }
}
