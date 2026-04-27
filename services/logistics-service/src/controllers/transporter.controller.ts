import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  ForbiddenException,
  UploadedFile,
  UseInterceptors,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { UploadedFilePayload } from '../types/uploaded-file.type';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { TransporterService } from '../services/transporter.service';
import { BecomeTransporterDto, UpdateTransporterDto } from '../dto/transporter.dto';
import { ActorKycService } from '../services/actor-kyc.service';
import {
  KycDocumentResponseDto,
  UploadKycDocumentDto,
} from '../dto/kyc.dto';

@ApiTags('Transporters')
@ApiBearerAuth('access-token')
@Controller('transporters')
export class TransporterController {
  constructor(
    private readonly transporterService: TransporterService,
    private readonly actorKycService: ActorKycService,
  ) { }

  @Post('become')
  @ApiOperation({
    summary: 'Devenir transporteur — créer son profil véhicule',
    description:
      '**Contexte** : Appelé par un utilisateur authentifié qui veut créer son profil transporteur, même s’il ne porte pas encore le rôle `transporter`.\n\n' +
      '**Comportement** :\n' +
      '- Crée un transporteur (véhicule) avec les données envoyées.\n' +
      '- Associe automatiquement ce transporteur à l’utilisateur connecté : le champ `representantId` du body est **ignoré** et remplacé par l’ID de l’utilisateur courant.\n' +
      '- Le payload est le même que pour la création admin (CreateTransporterDto), sans attribution de rôle.\n\n' +
      '**Authentification** : JWT requis.',
  })
  @ApiBody({
    type: BecomeTransporterDto,
    description:
      'Données du transporteur (nom, type, capacités, zones, contact, etc.). Le backend rattache automatiquement la création à l’utilisateur connecté.',
  })
  @ApiResponse({
    status: 201,
    description: 'Transporteur créé avec succès. Retourne l’entité transporteur créée (id, name, type, capacités, representantId = utilisateur connecté, etc.).',
  })
  @ApiResponse({ status: 400, description: 'Données invalides (validation du body : champs requis, types, limites).' })
  @ApiResponse({ status: 401, description: 'Non authentifié (token absent ou invalide).' })
  async becomeTransporter(
    @Body() dto: BecomeTransporterDto,
    @CurrentUser() user: AuthPayload,
  ) {
    const userId = String(user.id);
    return this.transporterService.become(userId, dto);
  }

  @Get('by-representant/:representantId')
  @ApiOperation({
    summary: 'Obtenir les transporteurs gérés par un représentant',
    description: 'Récupère tous les transporteurs gérés par un représentant spécifique. Un transporteur ne peut consulter que ses propres véhicules.'
  })
  @ApiParam({
    name: 'representantId',
    description: 'ID du représentant (user ID from users-service)',
    example: 'user-uuid-123'
  })
  @ApiResponse({
    status: 200,
    description: 'Transporteurs du représentant récupérés avec succès'
  })
  @ApiResponse({
    status: 403,
    description: 'Accès refusé - Vous ne pouvez consulter que vos propres transporteurs'
  })
  async getTransportersByRepresentant(
    @Param('representantId') representantId: string,
    @CurrentUser() user: AuthPayload,
  ) {
    // Vérifier que le user demande SES propres transporteurs (sauf admin)
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(user.id) !== representantId) {
      throw new ForbiddenException('Vous ne pouvez consulter que vos propres transporteurs');
    }

    return this.transporterService.getTransportersByRepresentant(representantId);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Mettre à jour un transporteur',
    description:
      'Met à jour le profil d’un transporteur. Un transporteur non admin ne peut modifier que ses propres véhicules.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID du transporteur',
    example: 'uuid-v4-string',
  })
  @ApiResponse({
    status: 200,
    description: 'Transporteur mis à jour avec succès',
  })
  @ApiResponse({
    status: 403,
    description: 'Accès refusé si le transporteur ne vous appartient pas',
  })
  async updateTransporter(
    @Param('id') id: string,
    @Body() dto: UpdateTransporterDto,
    @CurrentUser() user: AuthPayload,
  ) {
    const existing = await this.transporterService.findById(id);

    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(existing.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez modifier que vos propres transporteurs');
    }

    const payload = isAdmin ? dto : { ...dto, representantId: undefined };
    return this.transporterService.update(id, payload);
  }

  @Get(':id/kyc-documents')
  @ApiOperation({ summary: 'Lister les documents KYC d’un transporteur' })
  @ApiResponse({ status: 200, type: [KycDocumentResponseDto] })
  async listKycDocuments(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
  ) {
    const transporter = await this.transporterService.findById(id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(transporter.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez consulter que vos propres documents KYC');
    }

    return this.actorKycService.listDocuments('TRANSPORTER', id);
  }

  @Post(':id/kyc-documents')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Uploader un document KYC pour un transporteur' })
  @ApiBody({ type: UploadKycDocumentDto })
  @ApiResponse({ status: 201, type: KycDocumentResponseDto })
  async uploadKycDocument(
    @Param('id') id: string,
    @Body() body: UploadKycDocumentDto,
    @UploadedFile() file: UploadedFilePayload,
    @CurrentUser() user: AuthPayload,
  ) {
    const transporter = await this.transporterService.findById(id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(transporter.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez téléverser que pour vos propres transporteurs');
    }

    return this.actorKycService.uploadDocument('TRANSPORTER', id, body.documentType, file);
  }

  @Get(':id/kyc-documents/:documentId/download')
  @ApiOperation({ summary: 'Télécharger un document KYC de transporteur' })
  async downloadKycDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @CurrentUser() user: AuthPayload,
    @Res() res: Response,
  ): Promise<void> {
    const transporter = await this.transporterService.findById(id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(transporter.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez télécharger que vos propres documents KYC');
    }

    const file = await this.actorKycService.getDocumentBinary(documentId, {
      actorType: 'TRANSPORTER',
      actorId: id,
    });

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalFilename)}"`);
    res.send(file.content);
  }
}
