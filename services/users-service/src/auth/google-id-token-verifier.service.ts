import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createPublicKey, verify } from 'node:crypto';

type GoogleJwk = {
  kid: string;
  kty: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
};

type GoogleJwksResponse = {
  keys: GoogleJwk[];
};

type GoogleTokenHeader = {
  alg?: string;
  kid?: string;
  typ?: string;
};

type GoogleTokenPayload = {
  aud?: string | string[];
  email?: string;
  email_verified?: boolean;
  exp?: number;
  iat?: number;
  iss?: string;
  name?: string;
  nbf?: number;
  picture?: string;
  sub?: string;
};

export type VerifiedGoogleIdentity = {
  email: string;
  emailVerified: boolean;
  picture?: string;
  provider: 'google';
  providerUserId: string;
};

type CachedGoogleJwks = {
  expiresAt: number;
  keys: GoogleJwk[];
};

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = new Set([
  'accounts.google.com',
  'https://accounts.google.com',
]);
const GOOGLE_CLOCK_SKEW_SECONDS = 60;

@Injectable()
export class GoogleIdTokenVerifierService {
  private readonly logger = new Logger(GoogleIdTokenVerifierService.name);
  private cachedJwks: CachedGoogleJwks | null = null;

  async verifyIdToken(idToken: string): Promise<VerifiedGoogleIdentity> {
    const audience = this.getAllowedAudiences();
    const parts = idToken.split('.');

    if (parts.length !== 3) {
      throw new UnauthorizedException('Token Google invalide.');
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const header = this.decodeTokenPart<GoogleTokenHeader>(
      encodedHeader,
      'header',
    );
    const payload = this.decodeTokenPart<GoogleTokenPayload>(
      encodedPayload,
      'payload',
    );

    if (header.alg !== 'RS256' || !header.kid) {
      throw new UnauthorizedException('Token Google invalide.');
    }

    const key = await this.getSigningKey(header.kid);
    const publicKey = createPublicKey({
      key: key as any,
      format: 'jwk',
    });
    const signedContent = `${encodedHeader}.${encodedPayload}`;
    const signature = this.decodeBase64Url(encodedSignature);
    const isValidSignature = verify(
      'RSA-SHA256',
      Buffer.from(signedContent),
      publicKey,
      signature,
    );

    if (!isValidSignature) {
      throw new UnauthorizedException('Signature Google invalide.');
    }

    this.assertClaims(payload, audience);

    if (!payload.email || !payload.sub) {
      throw new UnauthorizedException(
        'Le compte Google ne fournit pas les informations requises.',
      );
    }

    return {
      email: payload.email.toLowerCase(),
      emailVerified: payload.email_verified === true,
      picture: payload.picture,
      provider: 'google',
      providerUserId: payload.sub,
    };
  }

  private decodeTokenPart<T>(value: string, label: string): T {
    try {
      return JSON.parse(this.decodeBase64Url(value).toString('utf8')) as T;
    } catch (error) {
      this.logger.warn(
        `Unable to decode Google token ${label}: ${(error as Error).message}`,
      );
      throw new UnauthorizedException('Token Google invalide.');
    }
  }

  private decodeBase64Url(value: string): Buffer {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    );
    return Buffer.from(padded, 'base64');
  }

  private async getSigningKey(kid: string): Promise<GoogleJwk> {
    const jwks = await this.getGoogleJwks();
    const key = jwks.find((item) => item.kid === kid && item.kty === 'RSA');

    if (!key || !key.n || !key.e) {
      throw new UnauthorizedException(
        'Clé de signature Google introuvable pour ce token.',
      );
    }

    return key;
  }

  private async getGoogleJwks(): Promise<GoogleJwk[]> {
    if (this.cachedJwks && this.cachedJwks.expiresAt > Date.now()) {
      return this.cachedJwks.keys;
    }

    let response: Response;
    try {
      response = await fetch(GOOGLE_JWKS_URL, {
        headers: { Accept: 'application/json' },
      });
    } catch (error) {
      this.logger.error(
        `Unable to fetch Google JWKS: ${(error as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'Impossible de vérifier la connexion Google pour le moment.',
      );
    }

    if (!response.ok) {
      this.logger.error(`Google JWKS endpoint returned ${response.status}`);
      throw new ServiceUnavailableException(
        'Impossible de vérifier la connexion Google pour le moment.',
      );
    }

    const body = (await response.json()) as GoogleJwksResponse;
    const maxAgeSeconds = this.parseCacheMaxAge(
      response.headers.get('cache-control'),
    );

    this.cachedJwks = {
      keys: body.keys ?? [],
      expiresAt: Date.now() + maxAgeSeconds * 1000,
    };

    return this.cachedJwks.keys;
  }

  private parseCacheMaxAge(cacheControl: string | null): number {
    const match = cacheControl?.match(/max-age=(\d+)/i);
    return match ? Number(match[1]) : 3600;
  }

  private assertClaims(
    payload: GoogleTokenPayload,
    audiences: Set<string>,
  ): void {
    if (!payload.iss || !GOOGLE_ISSUERS.has(payload.iss)) {
      throw new UnauthorizedException('Issuer Google invalide.');
    }

    const payloadAudiences = Array.isArray(payload.aud)
      ? payload.aud
      : payload.aud
        ? [payload.aud]
        : [];
    const hasMatchingAudience = payloadAudiences.some((value) =>
      audiences.has(value),
    );

    if (!hasMatchingAudience) {
      throw new UnauthorizedException('Audience Google invalide.');
    }

    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now - GOOGLE_CLOCK_SKEW_SECONDS) {
      throw new UnauthorizedException('Token Google expiré.');
    }

    if (payload.nbf && payload.nbf > now + GOOGLE_CLOCK_SKEW_SECONDS) {
      throw new UnauthorizedException('Token Google invalide.');
    }

    if (payload.iat && payload.iat > now + GOOGLE_CLOCK_SKEW_SECONDS) {
      throw new UnauthorizedException('Token Google invalide.');
    }

    if (payload.email_verified !== true) {
      throw new UnauthorizedException(
        'Le compte Google doit avoir une adresse email vérifiée.',
      );
    }
  }

  private getAllowedAudiences(): Set<string> {
    const configured = process.env.GOOGLE_CLIENT_ID?.split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (!configured || configured.length === 0) {
      throw new ServiceUnavailableException(
        'GOOGLE_CLIENT_ID est requis pour activer la connexion Google.',
      );
    }

    return new Set(configured);
  }
}
