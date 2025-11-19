import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Query,
  Param,
  Body,
  ValidationPipe,
  UsePipes,
  NotFoundException,
  Req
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
import { RelayPointService } from '../services/relay-point.service';
import {
  SearchRelayPointsDto,
  RelayPointResponseDto,
  SearchRelayPointsResponseDto,
  CreateRelayPointDto,
  UpdateRelayPointDto
} from '../dto/relay-point.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Public, Roles } from '@lebonplan/shared-auth';
import { RelayPoint } from '../database/schema';
import { DeliveryStepInfoDto } from 'src/dto/package.dto';

@ApiTags('Relay Points')
@ApiBearerAuth('access-token')
@Controller('relay-points')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class RelayPointController {
  constructor(
    private readonly relayPointService: RelayPointService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @Roles('admin')
  @ApiOperation({
    summary: 'Obtenir tous les points relais (admin uniquement)',
    description: 'Récupère la liste complète de tous les points relais pour l\'administration'
  })
  @ApiResponse({
    status: 200,
    description: 'Liste de tous les points relais',
    type: [RelayPointResponseDto]
  })
  async getAllRelayPoints(
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<RelayPointResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    logger.info('Getting all relay points via API (admin)', { userId });

    const relayPoints = await this.relayPointService.getAllRelayPoints();

    logger.info('All relay points retrieved via API', {
      count: relayPoints.length,
      userId
    });

    return relayPoints.map(rp => this.mapToResponseDto(rp));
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

    const relayPoint = await this.relayPointService.getRelayPointById(id);
    if (!relayPoint) {
      throw new NotFoundException(`Point relais avec l'ID ${id} non trouvé`);
    }

    logger.info('Relay point retrieved via API', { id, userId });

    return this.mapToResponseDto(relayPoint);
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

    logger.info('Creating relay point via API', {
      createRelayPointDto,
      userId
    });

    try {
      const createdRelayPoint = await this.relayPointService.createRelayPoint(createRelayPointDto);

      logger.info('Relay point created successfully via API', {
        relayPointId: createdRelayPoint.id,
        representantId: createRelayPointDto.representantId,
        userId
      });

      return this.mapToResponseDto(createdRelayPoint);
    } catch (error) {
      logger.error('FAILED to create relay point via API - DETAILED ERROR', {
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

    logger.info('Updating relay point via API', {
      id,
      updateRelayPointDto,
      userId
    });

    try {
      const updatedRelayPoint = await this.relayPointService.updateRelayPoint(id, updateRelayPointDto);

      logger.info('Relay point updated successfully via API', {
        relayPointId: id,
        userId
      });

      return this.mapToResponseDto(updatedRelayPoint);
    } catch (error) {
      logger.error('FAILED to update relay point via API - DETAILED ERROR', {
        error: error.message,
        stack: error.stack,
        id,
        updateRelayPointDto,
        userId
      });
      throw error;
    }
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

    logger.info('Deleting relay point via API', {
      id,
      userId
    });

    try {
      await this.relayPointService.deleteRelayPoint(id);

      logger.info('Relay point deleted successfully via API', {
        relayPointId: id,
        userId
      });

      return { message: 'Relay point deleted successfully' };
    } catch (error) {
      logger.error('FAILED to delete relay point via API - DETAILED ERROR', {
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
      openingHours: relayPoint.openingHours ?? undefined,
      specialInstructions: relayPoint.specialInstructions ?? undefined
    };
  }
}