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
import { RelayPointService } from '../services/relay-point.service';
import {
  RelayPointResponseDto,
  CreateRelayPointDto,
  UpdateRelayPointDto
} from '../dto/relay-point.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { RelayPoint } from '../database/schema';
import { ActorKycService } from '../services/actor-kyc.service';
import { KycStatusDto, RejectActorKycDto, ReviewKycDocumentDto } from '../dto/kyc.dto';
import { UserRoleSyncService } from '../services/user-role-sync.service';

@ApiTags('Relay Points Administration')
@ApiBearerAuth('access-token')
@Controller('admin/relay-points')
export class RelayPointAdminController {
  constructor(
    private readonly relayPointService: RelayPointService,
    private readonly actorKycService: ActorKycService,
    private readonly userRoleSyncService: UserRoleSyncService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @Roles('admin')
  @ApiOperation({
    summary: 'Obtenir tous les points relais (admin uniquement)',
    description: 'Récupère la liste de tous les points relais, tous statuts (active, maintenance, full). Aucun filtre par statut.'
  })
  @ApiResponse({
    status: 200,
    description: 'Liste de tous les points relais',
    type: [RelayPointResponseDto]
  })
  async getAllRelayPoints(
    @Query('kycStatus') kycStatus: 'pending' | 'approved' | 'rejected' | 'exempt' | undefined,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<RelayPointResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting all relay points (admin)', { userId });

    const relayPoints = await this.relayPointService.getAllRelayPoints(kycStatus);

    logger.info('All relay points retrieved (admin)', {
      count: relayPoints.length,
      userId
    });

    return relayPoints.map(rp => this.mapToResponseDto(rp));
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Obtenir un point relais par ID (admin uniquement)',
    description: 'Récupère les détails d’un point relais spécifique pour l’administration',
  })
  @ApiParam({
    name: 'id',
    description: 'ID unique du point relais',
    example: 'uuid-v4-string',
  })
  @ApiResponse({
    status: 200,
    description: 'Point relais récupéré avec succès',
    type: RelayPointResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Point relais non trouvé',
  })
  async getRelayPointById(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<RelayPointResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting relay point by ID (admin)', {
      relayPointId: id,
      userId,
    });

    const relayPoint = await this.relayPointService.getRelayPointById(id);

    logger.info('Relay point retrieved (admin)', {
      relayPointId: id,
      userId,
    });

    return this.mapToResponseDto(relayPoint);
  }

  @Post()
  @Roles('admin')
  @ApiOperation({
    summary: 'Créer un nouveau point relais (admin uniquement)',
    description: 'Crée un nouveau point relais avec représentant gestionnaire'
  })
  @ApiBody({ type: CreateRelayPointDto })
  @ApiResponse({
    status: 201,
    description: 'Point relais créé avec succès',
    type: RelayPointResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Données invalides'
  })
  async createRelayPoint(
    @Body() createRelayPointDto: CreateRelayPointDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<RelayPointResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Creating relay point (admin)', {
      createRelayPointDto,
      userId
    });

    try {
      const createdRelayPoint = await this.relayPointService.createRelayPoint(createRelayPointDto);
      await this.userRoleSyncService.ensureRole(createdRelayPoint.representantId, 'relay_point_representative');
      await this.actorKycService.setActorApproved('RELAY_POINT', createdRelayPoint.id);
      const approvedRelayPoint = await this.relayPointService.getRelayPointById(createdRelayPoint.id);

      logger.info('Relay point created successfully (admin)', {
        relayPointId: createdRelayPoint.id,
        representantId: createRelayPointDto.representantId,
        userId
      });

      return this.mapToResponseDto(approvedRelayPoint);
    } catch (error) {
      logger.error('FAILED to create relay point (admin)', {
        error: error.message,
        stack: error.stack,
        createRelayPointDto,
        userId
      });
      throw error;
    }
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Mettre à jour un point relais (admin uniquement)',
    description: 'Met à jour les informations d\'un point relais existant'
  })
  @ApiParam({
    name: 'id',
    description: 'ID unique du point relais',
    example: 'uuid-v4-string'
  })
  @ApiBody({ type: UpdateRelayPointDto })
  @ApiResponse({
    status: 200,
    description: 'Point relais mis à jour avec succès',
    type: RelayPointResponseDto
  })
  @ApiResponse({
    status: 404,
    description: 'Point relais non trouvé'
  })
  @ApiResponse({
    status: 400,
    description: 'Données invalides'
  })
  async updateRelayPoint(
    @Param('id') id: string,
    @Body() updateRelayPointDto: UpdateRelayPointDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<RelayPointResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Updating relay point (admin)', {
      id,
      updateRelayPointDto,
      userId
    });

    try {
      const updatedRelayPoint = await this.relayPointService.updateRelayPoint(id, updateRelayPointDto);
      await this.userRoleSyncService.ensureRole(updatedRelayPoint.representantId, 'relay_point_representative');
      await this.actorKycService.setActorApproved('RELAY_POINT', id);
      const approvedRelayPoint = await this.relayPointService.getRelayPointById(id);

      logger.info('Relay point updated successfully (admin)', {
        relayPointId: id,
        userId
      });

      return this.mapToResponseDto(approvedRelayPoint);
    } catch (error) {
      logger.error('FAILED to update relay point (admin)', {
        error: error.message,
        stack: error.stack,
        id,
        updateRelayPointDto,
        userId
      });
      throw error;
    }
  }

  @Post(':id/approve')
  @Roles('admin')
  @ApiOperation({ summary: 'Valider le KYC d’un point relais' })
  async approve(@Param('id') id: string) {
    await this.actorKycService.setActorApproved('RELAY_POINT', id);
    const relayPoint = await this.relayPointService.getRelayPointById(id);
    return this.mapToResponseDto(relayPoint);
  }

  @Post(':id/reject')
  @Roles('admin')
  @ApiOperation({ summary: 'Rejeter le KYC d’un point relais' })
  async reject(@Param('id') id: string, @Body() body: RejectActorKycDto) {
    await this.actorKycService.setActorRejected('RELAY_POINT', id, body.reason);
    const relayPoint = await this.relayPointService.getRelayPointById(id);
    return this.mapToResponseDto(relayPoint);
  }

  @Post(':id/kyc-documents/:documentId/review')
  @Roles('admin')
  @ApiOperation({ summary: 'Réviser un document KYC de point relais' })
  async reviewDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Body() body: ReviewKycDocumentDto,
    @CurrentUser() user: AuthPayload,
  ) {
    await this.actorKycService.reviewDocument(documentId, body, String(user.id));
    const relayPoint = await this.relayPointService.getRelayPointById(id);
    return this.mapToResponseDto(relayPoint);
  }

  @Get(':id/kyc-documents/:documentId/download')
  @Roles('admin')
  @ApiOperation({ summary: 'Télécharger un document KYC de point relais (admin)' })
  async downloadDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.actorKycService.getDocumentBinary(documentId, {
      actorType: 'RELAY_POINT',
      actorId: id,
    });

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalFilename)}"`);
    res.send(file.content);
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({
    summary: 'Supprimer un point relais (admin uniquement)',
    description: 'Supprime un point relais existant'
  })
  @ApiParam({
    name: 'id',
    description: 'ID unique du point relais',
    example: 'uuid-v4-string'
  })
  @ApiResponse({
    status: 200,
    description: 'Point relais supprimé avec succès'
  })
  @ApiResponse({
    status: 404,
    description: 'Point relais non trouvé'
  })
  async deleteRelayPoint(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<{ message: string }> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Deleting relay point (admin)', {
      id,
      userId
    });

    try {
      await this.relayPointService.deleteRelayPoint(id);

      logger.info('Relay point deleted successfully (admin)', {
        relayPointId: id,
        userId
      });

      return { message: 'Relay point deleted successfully' };
    } catch (error) {
      logger.error('FAILED to delete relay point (admin)', {
        error: error.message,
        stack: error.stack,
        id,
        userId
      });
      throw error;
    }
  }

  /**
   * Map RelayPoint entity to RelayPointResponseDto
   * @param relayPoint RelayPoint entity
   * @returns RelayPointResponseDto
   */
  private mapToResponseDto(relayPoint: RelayPoint): RelayPointResponseDto {
    return {
      id: relayPoint.id,
      representantId: relayPoint.representantId,
      name: relayPoint.name,
      address: relayPoint.address,
      latitude: relayPoint.latitude ?? undefined,
      longitude: relayPoint.longitude ?? undefined,
      capacityWeightGrams: relayPoint.capacityWeightGrams,
      capacityHeightCm: relayPoint.capacityHeightCm,
      capacityWidthCm: relayPoint.capacityWidthCm,
      contactPerson: relayPoint.contactPerson ?? undefined,
      contactPhone: relayPoint.contactPhone ?? undefined,
      contactEmail: relayPoint.contactEmail ?? undefined,
      status: relayPoint.status,
      kycStatus: relayPoint.kycStatus as KycStatusDto,
      openingHours: relayPoint.openingHours ?? undefined,
      specialInstructions: relayPoint.specialInstructions ?? undefined
    };
  }
}
