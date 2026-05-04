// src/auth/jwt-payload.interface.ts
export interface JwtPayload {
  sub?: string;
  /**
   * L'ID unique de l'utilisateur
   */
  id: number;

  /**
   * Le nom d'utilisateur affichable
   */
  username?: string | null;

  /**
   * L'email de l'utilisateur
   */
  email: string;

  /**
   * Les rôles auxquels l'utilisateur appartient
   */
  roles?: string[];

  /**
   * Horodatage d'émission du token (fourni par JWT)
   */
  iat?: number;

  /**
   * Horodatage d'expiration du token (fourni par JWT)
   */
  exp?: number;

  /**
   * L'émetteur du token
   */
  iss?: string;

  /**
   * L'audience du token
   */
  aud?: string | string[];

  /**
   * La raison d'etre du token
   */
  purpose?: 'auth' | 'reset_password' | string;
}
