// src/auth/jwt-payload.interface.ts
export interface JwtPayload {
  /**
   * L'ID unique de l'utilisateur
   */
  id: number;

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
   * La raison d'etre du token
   */
  purpose?: string;
}
