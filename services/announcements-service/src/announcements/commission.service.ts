import { Injectable } from '@nestjs/common';

export interface CommissionTier {
  min: number;
  max: number;
  percentage: number;
}

@Injectable()
export class CommissionService {
  private readonly commissionTiers: CommissionTier[] = [
    { min: 0, max: 5000, percentage: 8.0 },
    { min: 5001, max: 10000, percentage: 7.5 },
    { min: 10001, max: 25000, percentage: 6.5 },
    { min: 25001, max: 50000, percentage: 5.1 },
    { min: 50001, max: 100000, percentage: 4.8 },
    { min: 100001, max: 150000, percentage: 4.8 },
    { min: 150001, max: 200000, percentage: 4.8 },
    { min: 200001, max: 250000, percentage: 4.8 },
    { min: 250001, max: 500000, percentage: 5.1 },
    { min: 500001, max: Infinity, percentage: 5.1 },
  ];

  /**
   * Calcule la commission en fonction du montant de l'annonce
   * @param amount Montant de l'annonce
   * @param categoryId ID de la catégorie (non utilisé pour le moment)
   * @returns Montant de la commission
   */
  calculateCommission(amount: number, categoryId?: string): number {
    if (amount < 0) {
      throw new Error('Le montant ne peut pas être négatif');
    }

    const tier = this.getCommissionTier(amount);
    const commission = (amount * tier.percentage) / 100;
    
    return Math.round(commission * 100) / 100; // Arrondir à 2 décimales
  }

  /**
   * Trouve la tranche tarifaire correspondant au montant
   * @param amount Montant de l'annonce
   * @returns Tranche tarifaire
   */
  private getCommissionTier(amount: number): CommissionTier {
    const tier = this.commissionTiers.find(
      (t) => amount >= t.min && amount <= t.max
    );

    if (!tier) {
      throw new Error(`Aucune tranche tarifaire trouvée pour le montant ${amount}`);
    }

    return tier;
  }

  /**
   * Retourne toutes les tranches tarifaires
   * @returns Liste des tranches tarifaires
   */
  getCommissionTiers(): CommissionTier[] {
    return [...this.commissionTiers];
  }

  /**
   * Retourne les détails de la commission pour un montant donné
   * @param amount Montant de l'annonce
   * @param categoryId ID de la catégorie (non utilisé pour le moment)
   * @returns Détails de la commission
   */
  getCommissionDetails(amount: number, categoryId?: string) {
    const tier = this.getCommissionTier(amount);
    const commission = this.calculateCommission(amount, categoryId);

    return {
      amount,
      categoryId,
      tier: {
        min: tier.min,
        max: tier.max === Infinity ? null : tier.max,
        percentage: tier.percentage,
      },
      commission,
      commissionPercentage: tier.percentage,
    };
  }
}
