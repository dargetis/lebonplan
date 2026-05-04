// Decorators
export { CurrentUser } from './decorators/current-user.decorator';
export { Public, IS_PUBLIC_KEY } from './decorators/public.decorator';
export { Roles } from './decorators/roles.decorator';
export { AUTH_RUNTIME_TOKEN, AUTH_VERIFIER_TOKEN } from './constants';

// Guards
export { AuthGuard } from './guards/auth.guard';
export { DverifyAuthGuard } from './guards/dverify-auth.guard';
export { RolesGuard } from './guards/roles.guard';

// Interfaces
export { AuthPayload } from './interfaces/auth-payload.interface';
export { JwtPayload } from './interfaces/jwt-payload.interface';
export { RequestWithUser } from './interfaces/request-with-user.interface';

export {
  toAuthPayload,
  isAuthPayload,
  parseAudience,
} from './utils/auth-payload.util';

// Middleware
export { OptionalAuthMiddleware } from './middleware/optional-auth.middleware';
export { OptionalDverifyMiddleware } from './middleware/optional-dverify.middleware';

// Providers
export {
  createAuthVerifierProviders,
  type AuthVerifierProviderOptions,
} from './providers/auth-verifier.providers';
