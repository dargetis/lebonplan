import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { RelayPointRepositoryService } from '../repositories/relay-point.repository';
import { LoggerService } from '@lebonplan/shared-logging';
import { RelayPoint } from '../database/schema';
import { SearchRelayPointsDto } from '../dto/relay-point.dto';

@Injectable()
export class RelayPointService {
  constructor(
    private readonly relayPointRepo: RelayPointRepositoryService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Recherche de points relais par critères géographiques
   * @param searchParams Paramètres de recherche (coordonnées, adresse, ville)
   * @returns Liste des points relais disponibles
   */
  async searchRelayPoints(searchParams: SearchRelayPointsDto): Promise<RelayPoint[]> {
    this.logger.info('Searching relay points with compatibility check', { searchParams });

    // Validation: au moins un critère de recherche requis
    if (!searchParams.latitude && !searchParams.longitude && !searchParams.address && !searchParams.city) {
      throw new BadRequestException('Au moins un critère de recherche est requis (coordonnées, adresse ou ville)');
    }

    // Validation: latitude et longitude doivent être fournies ensemble
    if ((searchParams.latitude && !searchParams.longitude) || (!searchParams.latitude && searchParams.longitude)) {
      throw new BadRequestException('Latitude et longitude doivent être fournies ensemble');
    }

    try {
      const relayPoints = await this.relayPointRepo.searchNearby({
        latitude: searchParams.latitude,
        longitude: searchParams.longitude,
        address: searchParams.address,
        city: searchParams.city,
        radiusKm: searchParams.radiusKm || 10,
        packageWeight: searchParams.packageWeight,
        packageHeight: searchParams.packageHeight,
        packageWidth: searchParams.packageWidth
      });

      this.logger.info('Relay points search completed', { 
        resultCount: relayPoints.length,
        searchParams 
      });

      return relayPoints;
    } catch (error) {
      this.logger.error('Error searching relay points',
        error instanceof Error ? error : new Error(String(error)),
        { searchParams }
      );
      throw error;
    }
  }

  /**
   * Obtenir un point relais par son ID
   * @param id ID du point relais
   * @returns Point relais ou erreur si non trouvé
   */
  async getRelayPointById(id: string): Promise<RelayPoint> {
    this.logger.info('Getting relay point by ID', { id });

    const relayPoint = await this.relayPointRepo.findById(id);
    if (!relayPoint) {
      throw new NotFoundException(`Point relais avec l'ID ${id} non trouvé`);
    }

    return relayPoint;
  }

  /**
   * Obtenir tous les points relais actifs et compatibles
   * @param packageDimensions Dimensions du package pour filtrage de compatibilité (optionnel)
   * @returns Liste des points relais actifs et compatibles
   */
  async getActiveRelayPoints(packageDimensions?: {
    packageWeight?: number;
    packageHeight?: number;
    packageWidth?: number;
  }): Promise<RelayPoint[]> {
    this.logger.info('Getting all active relay points', { packageDimensions });
    
    return await this.relayPointRepo.findActive({
      weight: packageDimensions?.packageWeight,
      height: packageDimensions?.packageHeight,
      width: packageDimensions?.packageWidth
    });
  }

  /**
   * Recherche par localisation précise (coordonnées GPS)
   * @param latitude Latitude
   * @param longitude Longitude  
   * @param radiusKm Rayon en kilomètres (défaut: 10km)
   * @returns Points relais dans le rayon spécifié
   */
  async findNearbyByCoordinates(latitude: number, longitude: number, radiusKm: number = 10): Promise<RelayPoint[]> {
    this.logger.info('Finding nearby relay points by coordinates', { latitude, longitude, radiusKm });

    return await this.relayPointRepo.findByLocation(latitude, longitude, radiusKm);
  }

  /**
   * Recherche par adresse textuelle
   * @param address Adresse à rechercher
   * @returns Points relais correspondant à l'adresse
   */
  async findByAddress(address: string): Promise<RelayPoint[]> {
    if (!address || address.trim().length < 3) {
      throw new BadRequestException('L\'adresse doit contenir au moins 3 caractères');
    }

    this.logger.info('Finding relay points by address', { address });
    return await this.relayPointRepo.findByAddress(address.trim());
  }

  /**
   * Recherche par ville/quartier
   * @param city Ville ou quartier à rechercher
   * @returns Points relais dans la ville/quartier
   */
  async findByCity(city: string): Promise<RelayPoint[]> {
    if (!city || city.trim().length < 2) {
      throw new BadRequestException('La ville doit contenir au moins 2 caractères');
    }

    this.logger.info('Finding relay points by city', { city });
    return await this.relayPointRepo.findByCity(city.trim());
  }

  /**
   * Vérifier si un point relais peut accepter un package selon ses dimensions
   * @param relayPointId ID du point relais
   * @param weightGrams Poids en grammes
   * @param heightCm Hauteur en cm
   * @param widthCm Largeur en cm
   * @returns true si compatible, false sinon
   */
  async checkCapacityCompatibility(
    relayPointId: string, 
    weightGrams: number, 
    heightCm: number, 
    widthCm: number
  ): Promise<boolean> {
    const relayPoint = await this.getRelayPointById(relayPointId);
    
    const isCompatible = weightGrams <= relayPoint.capacityWeightGrams && 
                        heightCm <= relayPoint.capacityHeightCm && 
                        widthCm <= relayPoint.capacityWidthCm;

    this.logger.info('Capacity compatibility check', {
      relayPointId,
      packageDimensions: { weightGrams, heightCm, widthCm },
      relayPointCapacity: { 
        maxWeightGrams: relayPoint.capacityWeightGrams,
        maxHeightCm: relayPoint.capacityHeightCm,
        maxWidthCm: relayPoint.capacityWidthCm 
      },
      isCompatible
    });

    return isCompatible;
  }

  /**
   * Vérifier la compatibilité d'un package avec un point relais (méthode helper)
   * @param relayPoint Point relais à tester
   * @param packageDimensions Dimensions du package
   * @returns true si compatible, false sinon
   */
  private isPackageCompatible(relayPoint: RelayPoint, packageDimensions: {
    weight?: number; // en grammes
    height?: number; // en cm
    width?: number;  // en cm
  }): boolean {
    if (packageDimensions.weight && packageDimensions.weight > relayPoint.capacityWeightGrams) {
      return false;
    }
    if (packageDimensions.height && packageDimensions.height > relayPoint.capacityHeightCm) {
      return false;
    }
    if (packageDimensions.width && packageDimensions.width > relayPoint.capacityWidthCm) {
      return false;
    }
    return true;
  }
}