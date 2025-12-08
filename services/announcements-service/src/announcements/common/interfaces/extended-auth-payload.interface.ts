import { AuthPayload } from '@lebonplan/shared-auth';

/**
 * Interface étendue pour AuthPayload avec les champs supplémentaires
 * nécessaires pour les annonces (rate, rateCount, profilePicture)
 */
export interface ExtendedAuthPayload extends AuthPayload {
  rate: number;
  rateCount: number;
  profilePicture: string | null;
}
