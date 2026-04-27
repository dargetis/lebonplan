import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AgencyRepository } from '../repositories/agency.repository';
import { RelayPointRepository } from '../repositories/relay-point.repository';
import { LoggerService } from '@lebonplan/shared-logging';
import { RelayPoint } from '../database/schema';
import { BecomeRelayPointDto, CreateRelayPointDto, SearchRelayPointsDto } from '../dto/relay-point.dto';
import { UserRoleSyncService } from './user-role-sync.service';

/**
 * Valide qu'une chaîne est un UUID v4 valide
 * @param id Chaîne à valider
 * @returns true si l'ID est un UUID valide
 */
function isValidUUID(id: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

@Injectable()
export class RelayPointService {
  constructor(
    private readonly relayPointRepo: RelayPointRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly logger: LoggerService,
    private readonly userRoleSyncService: UserRoleSyncService,
  ) {}

  private validateRelayPointSnapshot(data: Record<string, unknown>): void {
    const dto = plainToInstance(CreateRelayPointDto, data);
    const errors = validateSync(dto, {
      whitelist: true,
      forbidNonWhitelisted: false,
    });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }
  }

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
      this.logger.info('🔍 SERVICE: About to call repository with params', {
        repoParams: {
          latitude: searchParams.latitude,
          longitude: searchParams.longitude,
          address: searchParams.address,
          city: searchParams.city,
          radiusKm: searchParams.radiusKm || 10,
          packageWeight: searchParams.packageWeightGrams,
          packageHeight: searchParams.packageHeightCm,
          packageWidth: searchParams.packageWidthCm
        }
      });
      
      const relayPoints = await this.relayPointRepo.searchNearby({
        latitude: searchParams.latitude,
        longitude: searchParams.longitude,
        address: searchParams.address,
        city: searchParams.city,
        radiusKm: searchParams.radiusKm || 10,
        packageWeight: searchParams.packageWeightGrams,
        packageHeight: searchParams.packageHeightCm,
        packageWidth: searchParams.packageWidthCm
      });

      this.logger.info('🔍 SERVICE: Repository returned relay points', { 
        resultCount: relayPoints.length,
        firstRelayPoint: relayPoints.length > 0 ? {
          id: relayPoints[0].id,
          name: relayPoints[0].name,
          address: relayPoints[0].address,
          status: relayPoints[0].status
        } : null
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

    // Validation UUID
    if (!isValidUUID(id)) {
      throw new BadRequestException(`ID du point relais invalide. Format UUID attendu : ${id}`);
    }

    const relayPoint = await this.relayPointRepo.findById(id);
    if (!relayPoint) {
      throw new NotFoundException(`Point relais avec l'ID ${id} non trouvé`);
    }

    return relayPoint;
  }

  async getOperationalRelayPointById(id: string): Promise<RelayPoint> {
    const relayPoint = await this.getRelayPointById(id);

    if (!['approved', 'exempt'].includes(relayPoint.kycStatus)) {
      throw new NotFoundException(`Point relais avec l'ID ${id} non trouvé`);
    }

    if (relayPoint.kycStatus === 'exempt') {
      const agencyId = await this.agencyRepository.findAgencyByRelayPointId(id);
      if (!agencyId) {
        throw new NotFoundException(`Point relais avec l'ID ${id} non trouvé`);
      }

      const agency = await this.agencyRepository.findById(agencyId);
      const isOperational = agency?.isActive && ['approved', 'exempt'].includes(agency.kycStatus);
      if (!isOperational) {
        throw new NotFoundException(`Point relais avec l'ID ${id} non trouvé`);
      }
    }

    return relayPoint;
  }

  async findById(id: string): Promise<RelayPoint | null> {
    return await this.relayPointRepo.findById(id);
  }

  /**
   * Obtenir tous les points relais (admin uniquement), tous statuts (active, maintenance, full).
   * Pas de filtre par statut : l’admin doit voir tous les points pour les gérer.
   */
  async getAllRelayPoints(kycStatus?: 'pending' | 'approved' | 'rejected' | 'exempt'): Promise<RelayPoint[]> {
    this.logger.info('Getting all relay points (admin, all statuses)');
    return await this.relayPointRepo.findAllByKycStatus(kycStatus);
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
   * Obtenir tous les points relais gérés par un représentant
   * @param representantId ID du représentant (user ID from users-service)
   * @returns Liste des points relais gérés par ce représentant
   */
  async getRelayPointsByRepresentant(representantId: string): Promise<RelayPoint[]> {
    this.logger.info('Getting relay points by representant', { representantId });

    if (!representantId || representantId.trim().length === 0) {
      throw new BadRequestException('L\'ID du représentant est requis');
    }

    const relayPoints = await this.relayPointRepo.findByRepresentantId(representantId);
    
    this.logger.info('Relay points retrieved for representant', { 
      representantId, 
      count: relayPoints.length 
    });

    return relayPoints;
  }

  async getEligibleRelayPointsByRepresentant(representantId: string): Promise<RelayPoint[]> {
    return await this.relayPointRepo.findEligibleByRepresentantId(representantId);
  }

  /**
   * Créer un nouveau point relais avec représentant
   * @param relayPointData Données du point relais
   * @returns Point relais créé
   */
  async createRelayPoint(relayPointData: {
    representantId: string;
    name: string;
    address: string;
    city: string;
    latitude?: string;
    longitude?: string;
    capacityWeightGrams: number;
    capacityHeightCm: number;
    capacityWidthCm: number;
    contactPerson?: string;
    contactPhone?: string;
    contactEmail?: string;
    openingHours?: string;
    specialInstructions?: string;
  }): Promise<RelayPoint> {
    this.logger.info('Creating new relay point', { 
      representantId: relayPointData.representantId,
      name: relayPointData.name 
    });

    // Validation du représentant
    if (!relayPointData.representantId || relayPointData.representantId.trim().length === 0) {
      throw new BadRequestException('L\'ID du représentant est requis');
    }

    // Validation des capacités
    if (relayPointData.capacityWeightGrams <= 0 || 
        relayPointData.capacityHeightCm <= 0 || 
        relayPointData.capacityWidthCm <= 0) {
      throw new BadRequestException('Les capacités du point relais doivent être positives');
    }

    try {
      const newRelayPoint = await this.relayPointRepo.create({
        representantId: relayPointData.representantId,
        name: relayPointData.name,
        address: relayPointData.address,
        city: relayPointData.city,
        latitude: relayPointData.latitude,
        longitude: relayPointData.longitude,
        capacityWeightGrams: relayPointData.capacityWeightGrams,
        capacityHeightCm: relayPointData.capacityHeightCm,
        capacityWidthCm: relayPointData.capacityWidthCm,
        contactPerson: relayPointData.contactPerson,
        contactPhone: relayPointData.contactPhone,
        contactEmail: relayPointData.contactEmail,
        openingHours: relayPointData.openingHours,
        specialInstructions: relayPointData.specialInstructions,
        status: 'active',
        kycStatus: 'pending',
      });

      this.logger.info('Relay point created successfully', { 
        id: newRelayPoint.id,
        representantId: relayPointData.representantId
      });

      return newRelayPoint;
    } catch (error) {
      this.logger.error('Failed to create relay point',
        error instanceof Error ? error : new Error(String(error)),
        { representantId: relayPointData.representantId }
      );
      throw error;
    }
  }

  async becomeRelayPoint(representantId: string, relayPointData: BecomeRelayPointDto): Promise<RelayPoint> {
    const relayPoint = await this.createRelayPoint({
      representantId,
      name: relayPointData.name,
      address: relayPointData.address,
      city: relayPointData.city,
      latitude: relayPointData.latitude,
      longitude: relayPointData.longitude,
      capacityWeightGrams: relayPointData.capacityWeightGrams,
      capacityHeightCm: relayPointData.capacityHeightCm,
      capacityWidthCm: relayPointData.capacityWidthCm,
      contactPerson: relayPointData.contactPerson,
      contactPhone: relayPointData.contactPhone,
      contactEmail: relayPointData.contactEmail,
      openingHours: relayPointData.openingHours,
      specialInstructions: relayPointData.specialInstructions,
    });

    await this.userRoleSyncService.ensureRole(representantId, 'relay_point_representative');

    return relayPoint;
  }

  /**
   * Mettre à jour un point relais
   * @param id ID du point relais
   * @param updateData Données de mise à jour
   * @returns Point relais mis à jour
   */
  async updateRelayPoint(id: string, updateData: Partial<{
    representantId: string;
    name: string;
    address: string;
    city: string;
    latitude: string;
    longitude: string;
    capacityWeightGrams: number;
    capacityHeightCm: number;
    capacityWidthCm: number;
    contactPerson: string;
    contactPhone: string;
    contactEmail: string;
    status: 'active' | 'maintenance' | 'full';
    openingHours: string;
    specialInstructions: string;
    kycStatus: 'pending' | 'approved' | 'rejected' | 'exempt';
  }>): Promise<RelayPoint> {
    this.logger.info('Updating relay point', { id, updateData });

    // Vérifier que le point relais existe
    const existingRelayPoint = await this.getRelayPointById(id);
    this.validateRelayPointSnapshot({
      representantId: updateData.representantId ?? existingRelayPoint.representantId,
      name: updateData.name ?? existingRelayPoint.name,
      address: updateData.address ?? existingRelayPoint.address,
      city: updateData.city ?? existingRelayPoint.city,
      latitude: updateData.latitude ?? existingRelayPoint.latitude,
      longitude: updateData.longitude ?? existingRelayPoint.longitude,
      capacityWeightGrams: updateData.capacityWeightGrams ?? existingRelayPoint.capacityWeightGrams,
      capacityHeightCm: updateData.capacityHeightCm ?? existingRelayPoint.capacityHeightCm,
      capacityWidthCm: updateData.capacityWidthCm ?? existingRelayPoint.capacityWidthCm,
      contactPerson: updateData.contactPerson ?? existingRelayPoint.contactPerson,
      contactPhone: updateData.contactPhone ?? existingRelayPoint.contactPhone,
      contactEmail: updateData.contactEmail ?? existingRelayPoint.contactEmail,
      openingHours: updateData.openingHours ?? existingRelayPoint.openingHours,
      specialInstructions: updateData.specialInstructions ?? existingRelayPoint.specialInstructions,
    });

    // Validation des capacités si fournies
    if (updateData.capacityWeightGrams !== undefined && updateData.capacityWeightGrams <= 0) {
      throw new BadRequestException('La capacité de poids doit être positive');
    }
    if (updateData.capacityHeightCm !== undefined && updateData.capacityHeightCm <= 0) {
      throw new BadRequestException('La capacité de hauteur doit être positive');
    }
    if (updateData.capacityWidthCm !== undefined && updateData.capacityWidthCm <= 0) {
      throw new BadRequestException('La capacité de largeur doit être positive');
    }

    try {
      const agencyId = await this.agencyRepository.findAgencyByRelayPointId(id);
      const shouldResetKyc = !agencyId && [
        updateData.name,
        updateData.address,
        updateData.latitude,
        updateData.longitude,
        updateData.capacityWeightGrams,
        updateData.capacityHeightCm,
        updateData.capacityWidthCm,
        updateData.contactPerson,
        updateData.contactPhone,
        updateData.contactEmail,
        updateData.openingHours,
        updateData.specialInstructions,
      ].some((value) => value !== undefined);

      const updatedRelayPoint = await this.relayPointRepo.update(id, {
        ...updateData,
        ...(shouldResetKyc ? { kycStatus: 'pending' } : {}),
      });
      if (!updatedRelayPoint) {
        throw new NotFoundException(`Impossible de mettre à jour le point relais ${id}`);
      }

      this.logger.info('Relay point updated successfully', { id });
      return updatedRelayPoint;
    } catch (error) {
      this.logger.error('Failed to update relay point',
        error instanceof Error ? error : new Error(String(error)),
        { id }
      );
      throw error;
    }
  }

  /**
   * Vérifier si un utilisateur est le représentant d'un point relais
   * @param relayPointId ID du point relais
   * @param userId ID de l'utilisateur
   * @returns true si l'utilisateur est le représentant, false sinon
   */
  async isRepresentant(relayPointId: string, userId: string): Promise<boolean> {
    try {
      const relayPoint = await this.getRelayPointById(relayPointId);
      return relayPoint.representantId === userId;
    } catch (error) {
      this.logger.warn('Error checking representant status', { relayPointId, userId });
      return false;
    }
  }

  /**
   * Supprimer un point relais
   * @param id ID du point relais
   * @returns Point relais supprimé
   */
  async deleteRelayPoint(id: string): Promise<RelayPoint> {
    this.logger.info('Deleting relay point', { id });

    // Vérifier que le point relais existe
    await this.getRelayPointById(id);

    const blockers: string[] = [];
    const agencyId = await this.agencyRepository.findAgencyByRelayPointId(id);
    if (agencyId) {
      blockers.push(`Point relais rattaché à l'agence ${agencyId}`);
    }

    const packageRefs = await this.relayPointRepo.countPackageReferences(id);
    if (packageRefs > 0) {
      blockers.push(`Référencé par ${packageRefs} colis`);
    }

    const deliveryStepRefs = await this.relayPointRepo.countDeliveryStepReferences(id);
    if (deliveryStepRefs > 0) {
      blockers.push(`Référencé dans ${deliveryStepRefs} étape(s) de livraison`);
    }

    if (blockers.length > 0) {
      throw new ConflictException({
        message: 'Suppression du point relais impossible',
        blockers,
      });
    }

    try {
      const deletedRelayPoint = await this.relayPointRepo.delete(id);
      if (!deletedRelayPoint) {
        throw new NotFoundException(`Impossible de supprimer le point relais ${id}`);
      }

      this.logger.info('Relay point deleted successfully', { id });
      return deletedRelayPoint;
    } catch (error) {
      this.logger.error('Failed to delete relay point',
        error instanceof Error ? error : new Error(String(error)),
        { id }
      );
      throw error;
    }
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
