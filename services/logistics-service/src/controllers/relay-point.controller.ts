import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Query,
  Param,
  Body,
  NotFoundException,
  ForbiddenException,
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
  ApiQuery,
  ApiBody,
  ApiBearerAuth
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { UploadedFilePayload } from '../types/uploaded-file.type';
import { RelayPointService } from '../services/relay-point.service';
import {
  SearchRelayPointsDto,
  RelayPointResponseDto,
  SearchRelayPointsResponseDto,
  BecomeRelayPointDto,
  UpdateRelayPointDto
} from '../dto/relay-point.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Public } from '@lebonplan/shared-auth';
import { RelayPoint } from '../database/schema';
import { FileInterceptor } from '@nestjs/platform-express';
import { ActorKycService } from '../services/actor-kyc.service';
import {
  KycDocumentResponseDto,
  KycStatusDto,
  UploadKycDocumentDto,
} from '../dto/kyc.dto';

@ApiTags('Relay Points')
@ApiBearerAuth('access-token')
@Controller('relay-points')
export class RelayPointController {
  constructor(
    private readonly relayPointService: RelayPointService,
    private readonly actorKycService: ActorKycService,
    private readonly logger: LoggerService
  ) { }

  @Post('become')
  @ApiOperation({
    summary: 'Devenir point relais — créer son point relais',
    description:
      '**Contexte** : Appelé par un utilisateur authentifié qui veut créer son point relais, même s’il ne porte pas encore le rôle `relay_point_representative`.\n\n' +
      '**Comportement** :\n' +
      '- Crée un point relais avec les données envoyées (adresse, coordonnées, capacités, contact, horaires, etc.).\n' +
      '- Associe automatiquement ce point relais à l’utilisateur connecté : le champ `representantId` du body est **ignoré** et remplacé par l’ID de l’utilisateur courant.\n' +
      '- Le payload est le même que pour la création admin (CreateRelayPointDto). Latitude et longitude sont **obligatoires** côté service.\n\n' +
      '**Authentification** : JWT requis.',
  })
  @ApiBody({
    type: BecomeRelayPointDto,
    description:
      'Données du point relais (nom, adresse, ville, latitude, longitude, capacités, contact, horaires, etc.). Le backend rattache automatiquement la création à l’utilisateur connecté.',
  })
  @ApiResponse({
    status: 201,
    description: 'Point relais créé avec succès. Retourne l’entité point relais créée (id, name, address, representantId = utilisateur connecté, capacités, etc.).',
  })
  @ApiResponse({ status: 400, description: 'Données invalides (validation du body) ou latitude/longitude manquantes.' })
  @ApiResponse({ status: 401, description: 'Non authentifié (token absent ou invalide).' })
  async becomeRelayPoint(
    @Body() dto: BecomeRelayPointDto,
    @CurrentUser() user: AuthPayload,
  ) {
    const userId = String(user.id);
    this.logger.info('Become relay point', { userId });
    return this.relayPointService.becomeRelayPoint(userId, dto);
  }

  @Get('search')
  @Public()
  @ApiOperation({
    summary: 'Rechercher des points relais (relay points)',
    description: '**Recherche géolocalisée de points relais compatibles avec filtrage automatique**\n\n' +
      '📍 **Relay Point (Point Relais) :** Point de collecte et distribution intermédiaire dans le workflow de livraison\n\n' +
      '🔍 **Critères de recherche supportés :**\n' +
      '- Géolocalisation (latitude/longitude) avec rayon en km\n' +
      '- Recherche par adresse textuelle\n' +
      '- Filtrage par ville\n' +
      '- Compatibilité automatique avec dimensions du colis\n\n' +
      '🔗 **Relation avec livraisons :** Les points relais deviennent des étapes intermédiaires dans le workflow\n\n' +
      '📦 **Filtrage intelligent :** Exclusion automatique des points relais incompatibles (poids/taille)'
  })
  @ApiQuery({
    name: 'address',
    required: false,
    description: 'Adresse pour recherche textuelle',
    example: '123 Rue de la République, Paris'
  })
  @ApiQuery({
    name: 'city',
    required: false,
    description: 'Ville ou quartier pour recherche textuelle',
    example: 'Paris 11ème'
  })
  @ApiQuery({
    name: 'latitude',
    required: false,
    type: Number,
    description: 'Latitude pour recherche géolocalisée',
    example: 48.8566
  })
  @ApiQuery({
    name: 'longitude',
    required: false,
    type: Number,
    description: 'Longitude pour recherche géolocalisée',
    example: 2.3522
  })
  @ApiQuery({
    name: 'radiusKm',
    required: false,
    type: Number,
    description: 'Rayon de recherche en kilomètres (défaut: 10km)',
    example: 5
  })
  @ApiQuery({
    name: 'packageWeightGrams',
    required: false,
    type: Number,
    description: 'Poids du package pour vérification de compatibilité (en grammes)',
    example: 2500
  })
  @ApiQuery({
    name: 'packageHeightCm',
    required: false,
    type: Number,
    description: 'Hauteur du package pour vérification de compatibilité (en centimètres)',
    example: 30
  })
  @ApiQuery({
    name: 'packageWidthCm',
    required: false,
    type: Number,
    description: 'Largeur du package pour vérification de compatibilité (en centimètres)',
    example: 20
  })
  @ApiResponse({
    status: 200,
    description: 'Points relais trouvés avec succès',
    type: SearchRelayPointsResponseDto
  })
  @ApiResponse({
    status: 400,
    description: 'Paramètres de recherche invalides'
  })
  async searchRelayPoints(
    @Query() searchParams: SearchRelayPointsDto,
    @Req() req: any
  ): Promise<SearchRelayPointsResponseDto> {
    const logger = req.logger || this.logger;

    logger.info('Searching relay points via API', {
      searchParams
    });

    try {
      const relayPoints = await this.relayPointService.searchRelayPoints(searchParams);

      const response: SearchRelayPointsResponseDto = {
        relayPoints: relayPoints.map(rp => this.mapToResponseDto(rp)),
        total: relayPoints.length,
        searchParams
      };

      logger.info('Relay points search completed via API', {
        resultCount: relayPoints.length,
        // userId,
        searchParams
      });

      return response;
    } catch (error) {
      logger.error('FAILED to search relay points via API - DETAILED ERROR', {
        error: error.message,
        stack: error.stack,
        searchParams,
        // userId
      });
      throw error;
    }
  }

  @Get('active')
  @Public()
  @ApiOperation({
    summary: 'Obtenir tous les points relais actifs et compatibles',
    description: 'Récupère la liste de tous les points relais actifs et compatibles avec les dimensions du package si spécifiées'
  })
  @ApiQuery({
    name: 'packageWeightGrams',
    required: false,
    type: Number,
    description: 'Poids du package pour filtrage de compatibilité (en grammes)',
    example: 2500
  })
  @ApiQuery({
    name: 'packageHeightCm',
    required: false,
    type: Number,
    description: 'Hauteur du package pour filtrage de compatibilité (en centimètres)',
    example: 30
  })
  @ApiQuery({
    name: 'packageWidthCm',
    required: false,
    type: Number,
    description: 'Largeur du package pour filtrage de compatibilité (en centimètres)',
    example: 20
  })
  @ApiResponse({
    status: 200,
    description: 'Points relais actifs et compatibles récupérés avec succès',
    type: [RelayPointResponseDto]
  })
  async getActiveRelayPoints(
    @Req() req: any,
    @Query('packageWeightGrams') packageWeightGrams?: number,
    @Query('packageHeightCm') packageHeightCm?: number,
    @Query('packageWidthCm') packageWidthCm?: number
  ): Promise<RelayPointResponseDto[]> {
    const logger = req.logger || this.logger;

    logger.info('Getting active relay points via API', {
      packageDimensions: { packageWeightGrams, packageHeightCm, packageWidthCm }
    });

    const relayPoints = await this.relayPointService.getActiveRelayPoints({
      packageWeight: packageWeightGrams,
      packageHeight: packageHeightCm,
      packageWidth: packageWidthCm
    });

    logger.info('Active relay points retrieved via API', {
      count: relayPoints.length,
      // userId
    });

    return relayPoints.map(rp => this.mapToResponseDto(rp));
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtenir un point relais par ID',
    description: 'Récupère les détails complets d\'un point relais spécifique'
  })
  @ApiParam({
    name: 'id',
    description: 'ID unique du point relais',
    example: 'uuid-v4-string'
  })
  @ApiResponse({
    status: 200,
    description: 'Point relais trouvé',
    type: RelayPointResponseDto
  })
  @ApiResponse({
    status: 404,
    description: 'Point relais non trouvé'
  })
  async getRelayPointById(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<RelayPointResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting relay point by ID via API', { id, userId });

    const relayPoint = await this.relayPointService.getOperationalRelayPointById(id);

    logger.info('Relay point retrieved via API', { id, userId });

    return this.mapToResponseDto(relayPoint);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Mettre à jour un point relais',
    description:
      'Met à jour le profil d’un point relais. Un représentant non admin ne peut modifier que ses propres points relais.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID du point relais',
    example: 'uuid-v4-string',
  })
  @ApiResponse({
    status: 200,
    description: 'Point relais mis à jour avec succès',
    type: RelayPointResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Accès refusé si le point relais ne vous appartient pas',
  })
  async updateOwnRelayPoint(
    @Param('id') id: string,
    @Body() dto: UpdateRelayPointDto,
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
  ): Promise<RelayPointResponseDto> {
    const logger = req.logger || this.logger;
    const existing = await this.relayPointService.getRelayPointById(id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');

    if (!isAdmin && String(existing.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez modifier que vos propres points relais');
    }

    const payload = isAdmin ? dto : { ...dto, representantId: undefined };
    const updatedRelayPoint = await this.relayPointService.updateRelayPoint(id, payload);

    logger.info('Relay point updated via own profile route', {
      id,
      userId: String(user.id),
      isAdmin,
    });

    return this.mapToResponseDto(updatedRelayPoint);
  }

  @Get(':id/kyc-documents')
  @ApiOperation({ summary: 'Lister les documents KYC d’un point relais' })
  @ApiResponse({ status: 200, type: [KycDocumentResponseDto] })
  async listKycDocuments(
    @Param('id') id: string,
    @CurrentUser() user: AuthPayload,
  ) {
    const relayPoint = await this.relayPointService.getRelayPointById(id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(relayPoint.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez consulter que vos propres documents KYC');
    }

    return this.actorKycService.listDocuments('RELAY_POINT', id);
  }

  @Post(':id/kyc-documents')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Uploader un document KYC pour un point relais' })
  @ApiBody({ type: UploadKycDocumentDto })
  @ApiResponse({ status: 201, type: KycDocumentResponseDto })
  async uploadKycDocument(
    @Param('id') id: string,
    @Body() body: UploadKycDocumentDto,
    @UploadedFile() file: UploadedFilePayload,
    @CurrentUser() user: AuthPayload,
  ) {
    const relayPoint = await this.relayPointService.getRelayPointById(id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(relayPoint.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez téléverser que pour vos propres points relais');
    }

    return this.actorKycService.uploadDocument('RELAY_POINT', id, body.documentType, file);
  }

  @Get(':id/kyc-documents/:documentId/download')
  @ApiOperation({ summary: 'Télécharger un document KYC de point relais' })
  async downloadKycDocument(
    @Param('id') id: string,
    @Param('documentId') documentId: string,
    @CurrentUser() user: AuthPayload,
    @Res() res: Response,
  ): Promise<void> {
    const relayPoint = await this.relayPointService.getRelayPointById(id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');
    if (!isAdmin && String(relayPoint.representantId) !== String(user.id)) {
      throw new ForbiddenException('Vous ne pouvez télécharger que vos propres documents KYC');
    }

    const file = await this.actorKycService.getDocumentBinary(documentId, {
      actorType: 'RELAY_POINT',
      actorId: id,
    });

    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalFilename)}"`);
    res.send(file.content);
  }


  @Get('by-representant/:representantId')
  @ApiOperation({
    summary: 'Obtenir les points relais gérés par un représentant',
    description: 'Récupère tous les points relais gérés par un représentant spécifique'
  })
  @ApiParam({
    name: 'representantId',
    description: 'ID du représentant (user ID from users-service)',
    example: 'user-uuid-v4-string'
  })
  @ApiResponse({
    status: 200,
    description: 'Points relais du représentant récupérés avec succès',
    type: [RelayPointResponseDto]
  })
  @ApiResponse({
    status: 400,
    description: 'ID du représentant invalide'
  })
  async getRelayPointsByRepresentant(
    @Param('representantId') representantId: string,
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<RelayPointResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin');

    if (!isAdmin && userId !== representantId) {
      throw new ForbiddenException('Vous ne pouvez consulter que vos propres points relais');
    }

    logger.info('Getting relay points by representant via API', {
      representantId,
      userId
    });

    const relayPoints = await this.relayPointService.getRelayPointsByRepresentant(representantId);

    logger.info('Relay points retrieved for representant via API', {
      representantId,
      count: relayPoints.length,
      userId
    });

    return relayPoints.map(rp => this.mapToResponseDto(rp));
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
