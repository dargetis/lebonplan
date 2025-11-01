import { Injectable } from '@nestjs/common';
import { CommissionService } from './commission.service';

export interface PriceDisplayResult {
  displayPrice: number; // Prix affiché à l'acheteur
  sellerReceives: number; // Montant que reçoit le vendeur
  commission: number; // Commission calculée
  commissionPercentage: number; // Pourcentage de commission
  originalPrice: number; // Prix original de l'annonce
  discount: number; // Remise appliquée
  priceDisplayMode: string; // Mode d'affichage utilisé
}

@Injectable()
export class PriceDisplayService {
  constructor(private readonly commissionService: CommissionService) {}

  /**
   * Calcule le prix d'affichage selon le mode choisi
   * @param originalPrice Prix original de l'annonce
   * @param discount Remise en montant (pas en pourcentage)
   * @param priceDisplayMode Mode d'affichage ('without_commission' ou 'with_commission')
   * @param categoryId ID de la catégorie pour le calcul de commission
   * @returns Résultat du calcul des prix
   */
  calculateDisplayPrice(
    originalPrice: number,
    discount: number = 0,
    priceDisplayMode: string = 'without_commission',
    categoryId?: string,
  ): PriceDisplayResult {
    // Prix après remise
    const priceAfterDiscount = Math.max(0, originalPrice - discount);
    
    // Calcul de la commission sur le prix après remise
    const commissionDetails = this.commissionService.getCommissionDetails(
      priceAfterDiscount,
      categoryId,
    );

    if (priceDisplayMode === 'with_commission') {
      // Mode "avec commission" : l'acheteur voit le prix final avec commission
      const displayPrice = priceAfterDiscount + commissionDetails.commission;
      
      return {
        displayPrice,
        sellerReceives: priceAfterDiscount,
        commission: commissionDetails.commission,
        commissionPercentage: commissionDetails.commissionPercentage,
        originalPrice,
        discount,
        priceDisplayMode,
      };
    } else {
      // Mode "sans commission" : l'acheteur voit le prix sans commission
      return {
        displayPrice: priceAfterDiscount,
        sellerReceives: priceAfterDiscount,
        commission: commissionDetails.commission,
        commissionPercentage: commissionDetails.commissionPercentage,
        originalPrice,
        discount,
        priceDisplayMode,
      };
    }
  }

  /**
   * Calcule les prix pour une liste d'annonces de manière optimisée
   * @param announcements Liste des annonces
   * @returns Liste des annonces avec les prix calculés
   */
  calculateDisplayPricesForAnnouncements<T extends {
    price: number;
    discount?: number;
    priceDisplayMode?: string;
    categoryId?: string;
  }>(announcements: T[]): (T & { priceDisplay: PriceDisplayResult })[] {
    // Optimisation : calculer les commissions en lot pour éviter les appels répétés
    const priceAfterDiscountMap = new Map<string, number>();
    const commissionMap = new Map<string, { commission: number; percentage: number }>();
    
    // Première passe : calculer tous les prix après remise et commissions
    announcements.forEach(announcement => {
      const priceAfterDiscount = Math.max(0, announcement.price - (announcement.discount || 0));
      const key = `${priceAfterDiscount}_${announcement.categoryId || 'default'}`;
      
      if (!priceAfterDiscountMap.has(key)) {
        priceAfterDiscountMap.set(key, priceAfterDiscount);
        
        const commissionDetails = this.commissionService.getCommissionDetails(
          priceAfterDiscount,
          announcement.categoryId,
        );
        commissionMap.set(key, {
          commission: commissionDetails.commission,
          percentage: commissionDetails.commissionPercentage,
        });
      }
    });

    // Deuxième passe : appliquer les calculs avec les données mises en cache
    return announcements.map(announcement => {
      const priceAfterDiscount = Math.max(0, announcement.price - (announcement.discount || 0));
      const key = `${priceAfterDiscount}_${announcement.categoryId || 'default'}`;
      const commissionData = commissionMap.get(key)!;
      
      const priceDisplayMode = announcement.priceDisplayMode || 'without_commission';
      
      let displayPrice: number;
      if (priceDisplayMode === 'with_commission') {
        displayPrice = priceAfterDiscount + commissionData.commission;
      } else {
        displayPrice = priceAfterDiscount;
      }

      const priceDisplay: PriceDisplayResult = {
        displayPrice,
        sellerReceives: priceAfterDiscount,
        commission: commissionData.commission,
        commissionPercentage: commissionData.percentage,
        originalPrice: announcement.price,
        discount: announcement.discount || 0,
        priceDisplayMode,
      };

      return {
        ...announcement,
        priceDisplay,
      };
    });
  }

  /**
   * Calcule le prix d'affichage pour une seule annonce
   * @param announcement Annonce avec les champs nécessaires
   * @returns Annonce avec les prix calculés
   */
  calculateDisplayPriceForAnnouncement<T extends {
    price: number;
    discount?: number;
    priceDisplayMode?: string;
    categoryId?: string;
  }>(announcement: T): T & { priceDisplay: PriceDisplayResult } {
    const priceDisplay = this.calculateDisplayPrice(
      announcement.price,
      announcement.discount || 0,
      announcement.priceDisplayMode || 'without_commission',
      announcement.categoryId,
    );

    return {
      ...announcement,
      priceDisplay,
    };
  }
}
