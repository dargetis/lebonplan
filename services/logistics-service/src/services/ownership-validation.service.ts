import { Injectable } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { DeliveryRepositoryService } from '../repositories/delivery.repository';
import { RelayPointRepositoryService } from '../repositories/relay-point.repository';
import { TransporterRepositoryService } from '../repositories/transporter.repository';
import { LoggerService } from '@lebonplan/shared-logging';

@Injectable()
export class OwnershipValidationService {
  constructor(
    private readonly packageRepo: PackageRepositoryService,
    private readonly deliveryRepo: DeliveryRepositoryService,
    private readonly relayPointRepo: RelayPointRepositoryService,
    private readonly transporterRepo: TransporterRepositoryService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Valider que l'utilisateur est le vendeur du package de cette delivery
   */
  async validateSellerOwnership(userId: string, deliveryId: string): Promise<boolean> {
    this.logger.debug('Validating seller ownership', { userId, deliveryId });

    try {
      const delivery = await this.deliveryRepo.findById(deliveryId);
      if (!delivery) {
        this.logger.warn('Delivery not found for seller validation', { deliveryId });
        return false;
      }

      const packageData = await this.packageRepo.findById(delivery.packageId);
      if (!packageData) {
        this.logger.warn('Package not found for seller validation', { 
          deliveryId, 
          packageId: delivery.packageId 
        });
        return false;
      }

      const isOwner = packageData.sellerId === userId;
      
      this.logger.debug('Seller ownership validation result', { 
        userId, 
        deliveryId, 
        packageSellerId: packageData.sellerId,
        isOwner 
      });

      return isOwner;

    } catch (error) {
      this.logger.error('Failed to validate seller ownership',
        error instanceof Error ? error : new Error(String(error)),
        { userId, deliveryId }
      );
      return false;
    }
  }

  /**
   * Valider que l'utilisateur est l'acheteur du package de cette delivery
   */
  async validateBuyerOwnership(userId: string, deliveryId: string): Promise<boolean> {
    this.logger.debug('Validating buyer ownership', { userId, deliveryId });

    try {
      const delivery = await this.deliveryRepo.findById(deliveryId);
      if (!delivery) {
        this.logger.warn('Delivery not found for buyer validation', { deliveryId });
        return false;
      }

      const packageData = await this.packageRepo.findById(delivery.packageId);
      if (!packageData) {
        this.logger.warn('Package not found for buyer validation', { 
          deliveryId, 
          packageId: delivery.packageId 
        });
        return false;
      }

      const isOwner = packageData.buyerId === userId;
      
      this.logger.debug('Buyer ownership validation result', { 
        userId, 
        deliveryId, 
        packageBuyerId: packageData.buyerId,
        isOwner 
      });

      return isOwner;

    } catch (error) {
      this.logger.error('Failed to validate buyer ownership',
        error instanceof Error ? error : new Error(String(error)),
        { userId, deliveryId }
      );
      return false;
    }
  }

  /**
   * Valider que l'utilisateur est représentant d'au moins un point relais
   */
  async validateRelayPointRepresentative(userId: string, deliveryId?: string): Promise<boolean> {
    this.logger.debug('Validating relay point representative', { userId, deliveryId });

    try {
      const userRelayPoints = await this.relayPointRepo.findByRepresentantId(userId);
      const isRepresentative = userRelayPoints.length > 0;
      
      this.logger.debug('Relay point representative validation result', { 
        userId, 
        deliveryId,
        managedRelayPointsCount: userRelayPoints.length,
        isRepresentative 
      });

      return isRepresentative;

    } catch (error) {
      this.logger.error('Failed to validate relay point representative',
        error instanceof Error ? error : new Error(String(error)),
        { userId, deliveryId }
      );
      return false;
    }
  }

  /**
   * Valider que l'utilisateur est le transporteur représentant dans les étapes de cette delivery
   * Note: With the new step-based system, we check if the user is a transporter representative
   * for any TRANSPORTER steps in this delivery
   */
  async validateTransporterOwnership(userId: string, deliveryId: string): Promise<boolean> {
    this.logger.debug('Validating transporter ownership via steps', { userId, deliveryId });

    try {
      // Get all steps for this delivery where the user is involved as transporter
      const userSteps = await this.deliveryRepo.findStepsByActorUserId(deliveryId, userId);
      
      // Check if user has any TRANSPORTER roles in the steps
      const isTransporterInSteps = userSteps.some(step => 
        step.handlerType === 'TRANSPORTER' || step.recipientType === 'TRANSPORTER'
      );
      
      this.logger.debug('Transporter ownership validation result via steps', { 
        userId, 
        deliveryId, 
        userStepsCount: userSteps.length,
        isTransporterInSteps 
      });

      return isTransporterInSteps;

    } catch (error) {
      this.logger.error('Failed to validate transporter ownership',
        error instanceof Error ? error : new Error(String(error)),
        { userId, deliveryId }
      );
      return false;
    }
  }

  /**
   * Valider que l'utilisateur est représentant d'un point relais spécifique
   */
  async validateSpecificRelayPointOwnership(
    userId: string, 
    relayPointId: string
  ): Promise<boolean> {
    this.logger.debug('Validating specific relay point ownership', { userId, relayPointId });

    try {
      const relayPoint = await this.relayPointRepo.findById(relayPointId);
      if (!relayPoint) {
        this.logger.warn('Relay point not found for ownership validation', { relayPointId });
        return false;
      }

      const isOwner = relayPoint.representantId === userId;
      
      this.logger.debug('Specific relay point ownership validation result', { 
        userId, 
        relayPointId,
        relayPointRepresentantId: relayPoint.representantId,
        isOwner 
      });

      return isOwner;

    } catch (error) {
      this.logger.error('Failed to validate specific relay point ownership',
        error instanceof Error ? error : new Error(String(error)),
        { userId, relayPointId }
      );
      return false;
    }
  }

  /**
   * Valider ownership global - utile pour les endpoints qui acceptent plusieurs types d'acteurs
   */
  async validateAnyOwnership(
    userId: string, 
    deliveryId: string, 
    ownershipTypes: ('seller' | 'buyer' | 'transporter' | 'relay_point_rep')[]
  ): Promise<{
    hasOwnership: boolean;
    ownershipsFound: string[];
  }> {
    this.logger.debug('Validating any ownership', { userId, deliveryId, ownershipTypes });

    const ownershipsFound: string[] = [];

    try {
      // Paralléliser les validations pour optimiser
      const validationPromises = ownershipTypes.map(async (type) => {
        switch (type) {
          case 'seller':
            const isSeller = await this.validateSellerOwnership(userId, deliveryId);
            if (isSeller) ownershipsFound.push('seller');
            return isSeller;
            
          case 'buyer':
            const isBuyer = await this.validateBuyerOwnership(userId, deliveryId);
            if (isBuyer) ownershipsFound.push('buyer');
            return isBuyer;
            
          case 'transporter':
            const isTransporter = await this.validateTransporterOwnership(userId, deliveryId);
            if (isTransporter) ownershipsFound.push('transporter');
            return isTransporter;
            
          case 'relay_point_rep':
            const isRelayRep = await this.validateRelayPointRepresentative(userId, deliveryId);
            if (isRelayRep) ownershipsFound.push('relay_point_rep');
            return isRelayRep;
            
          default:
            return false;
        }
      });

      const results = await Promise.all(validationPromises);
      const hasOwnership = results.some(result => result === true);

      this.logger.debug('Any ownership validation result', { 
        userId, 
        deliveryId,
        requestedTypes: ownershipTypes,
        ownershipsFound,
        hasOwnership 
      });

      return { hasOwnership, ownershipsFound };

    } catch (error) {
      this.logger.error('Failed to validate any ownership',
        error instanceof Error ? error : new Error(String(error)),
        { userId, deliveryId, ownershipTypes }
      );
      return { hasOwnership: false, ownershipsFound: [] };
    }
  }
}