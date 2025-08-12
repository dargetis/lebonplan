import {
  Controller,
  Get,
  Query,
  Param,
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
  ApiBearerAuth
} from '@nestjs/swagger';
import { RelayPointService } from '../services/relay-point.service';
import { 
  SearchRelayPointsDto, 
  RelayPointResponseDto,
  SearchRelayPointsResponseDto
} from '../dto/relay-point.dto';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { RelayPoint } from '../database/schema';

@ApiTags('Relay Points')
@ApiBearerAuth('access-token')
@Controller('relay-points')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class RelayPointController {
  constructor(
    private readonly relayPointService: RelayPointService,
    private readonly logger: LoggerService
  ) {}

  @Get('search')
  @ApiOperation({
    summary: 'Rechercher des points relais',
    description: 'Recherche de points relais par géolocalisation (coordonnées GPS), adresse ou ville avec vérification automatique de compatibilité. Au moins un critère de localisation est requis.'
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
    name: 'packageWeight',
    required: false,
    type: Number,
    description: 'Poids du package pour vérification de compatibilité (en grammes)',
    example: 2500
  })
  @ApiQuery({
    name: 'packageHeight',
    required: false,
    type: Number,
    description: 'Hauteur du package pour vérification de compatibilité (en centimètres)',
    example: 30
  })
  @ApiQuery({
    name: 'packageWidth',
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
    @CurrentUser() user: AuthPayload,
    @Req() req: any
  ): Promise<SearchRelayPointsResponseDto> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);
    
    logger.info('Searching relay points via API', { 
      searchParams,
      userId 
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
        userId,
        searchParams
      });

      return response;
    } catch (error) {
      logger.error('FAILED to search relay points via API - DETAILED ERROR', {
        error: error.message,
        stack: error.stack,
        searchParams,
        userId
      });
      throw error;
    }
  }

  @Get('active')
  @ApiOperation({
    summary: 'Obtenir tous les points relais actifs et compatibles',
    description: 'Récupère la liste de tous les points relais actifs et compatibles avec les dimensions du package si spécifiées'
  })
  @ApiQuery({
    name: 'packageWeight',
    required: false,
    type: Number,
    description: 'Poids du package pour filtrage de compatibilité (en grammes)',
    example: 2500
  })
  @ApiQuery({
    name: 'packageHeight',
    required: false,
    type: Number,
    description: 'Hauteur du package pour filtrage de compatibilité (en centimètres)',
    example: 30
  })
  @ApiQuery({
    name: 'packageWidth',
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
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('packageWeight') packageWeight?: number,
    @Query('packageHeight') packageHeight?: number,
    @Query('packageWidth') packageWidth?: number
  ): Promise<RelayPointResponseDto[]> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);
    
    logger.info('Getting active relay points via API', { 
      userId,
      packageDimensions: { packageWeight, packageHeight, packageWidth }
    });

    const relayPoints = await this.relayPointService.getActiveRelayPoints({
      packageWeight,
      packageHeight,
      packageWidth
    });

    logger.info('Active relay points retrieved via API', {
      count: relayPoints.length,
      userId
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


  /**
   * Map RelayPoint entity to RelayPointResponseDto
   * @param relayPoint RelayPoint entity
   * @returns RelayPointResponseDto
   */
  private mapToResponseDto(relayPoint: RelayPoint): RelayPointResponseDto {
    return {
      id: relayPoint.id,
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