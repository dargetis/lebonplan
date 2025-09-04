import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { PaymentMethod, PHONE_PREFIXES } from '../../domain/enums/payment-method.enum';

export interface PhoneOperatorDetectionResult {
  operator: PaymentMethod;
  isValid: boolean;
  normalizedPhone: string;
}

@Injectable()
export class PhoneOperatorService {
  constructor(private readonly logger: LoggerService) {}

  /**
   * Détecte l'opérateur de paiement mobile basé sur le préfixe téléphonique camerounais
   */
  detectOperator(phoneNumber: string): PhoneOperatorDetectionResult {
    try {
      // Normaliser le numéro (supprimer espaces, tirets, parenthèses)
      const normalizedPhone = this.normalizePhoneNumber(phoneNumber);
      
      // Valider le format camerounais (9 chiffres)
      if (!this.isValidCameroonianPhone(normalizedPhone)) {
        this.logger.warn('Invalid Cameroonian phone number format', { 
          originalPhone: phoneNumber,
          normalizedPhone 
        });
        
        return {
          operator: PaymentMethod.ORANGE_MONEY, // Default fallback
          isValid: false,
          normalizedPhone
        };
      }

      // Extraire le préfixe (3 premiers chiffres)
      const prefix = normalizedPhone.substring(0, 3);
      
      // Détecter l'opérateur par préfixe
      const operator = this.getOperatorByPrefix(prefix);
      
      this.logger.debug('Phone operator detected successfully', {
        originalPhone: phoneNumber,
        normalizedPhone,
        prefix,
        operator,
        isValid: true
      });

      return {
        operator,
        isValid: true,
        normalizedPhone
      };
      
    } catch (error) {
      this.logger.error('Phone operator detection failed', 
        error instanceof Error ? error : new Error(String(error)),
        { phoneNumber }
      );
      
      return {
        operator: PaymentMethod.ORANGE_MONEY, // Default fallback
        isValid: false,
        normalizedPhone: phoneNumber
      };
    }
  }

  /**
   * Normalise un numéro de téléphone en supprimant tous les caractères non numériques
   */
  private normalizePhoneNumber(phoneNumber: string): string {
    // Supprimer tous les caractères non numériques
    let normalized = phoneNumber.replace(/\D/g, '');
    
    // Si commence par +237, supprimer le code pays
    if (normalized.startsWith('237')) {
      normalized = normalized.substring(3);
    }
    
    // Si commence par 00237, supprimer le code international
    if (normalized.startsWith('00237')) {
      normalized = normalized.substring(5);
    }
    
    return normalized;
  }

  /**
   * Valide qu'un numéro normalisé respecte le format camerounais (9 chiffres, commence par 6)
   */
  private isValidCameroonianPhone(normalizedPhone: string): boolean {
    // Doit faire exactement 9 chiffres et commencer par 6
    return /^6\d{8}$/.test(normalizedPhone);
  }

  /**
   * Détermine l'opérateur basé sur le préfixe de 3 chiffres
   */
  private getOperatorByPrefix(prefix: string): PaymentMethod {
    // Vérifier Orange Money (655-659)
    if ((PHONE_PREFIXES[PaymentMethod.ORANGE_MONEY] as readonly string[]).includes(prefix)) {
      return PaymentMethod.ORANGE_MONEY;
    }
    
    // Vérifier MTN MoMo (650-654, 670-679)
    if ((PHONE_PREFIXES[PaymentMethod.MTN_MOMO] as readonly string[]).includes(prefix)) {
      return PaymentMethod.MTN_MOMO;
    }
    
    // Par défaut Orange (au cas où de nouveaux préfixes apparaissent)
    this.logger.warn('Unknown phone prefix, defaulting to Orange', { prefix });
    return PaymentMethod.ORANGE_MONEY;
  }

  /**
   * Vérifie si un opérateur spécifique supporte un numéro donné
   */
  isOperatorSupported(phoneNumber: string, expectedOperator: PaymentMethod): boolean {
    const detection = this.detectOperator(phoneNumber);
    
    return detection.isValid && detection.operator === expectedOperator;
  }

  /**
   * Obtient la liste des préfixes supportés pour un opérateur
   */
  getSupportedPrefixes(operator: PaymentMethod): readonly string[] {
    return PHONE_PREFIXES[operator];
  }
}