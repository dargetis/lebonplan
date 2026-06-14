import { applyDecorators } from '@nestjs/common';
import {
  ApiOperation,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiResponse,
} from '@nestjs/swagger';

export function ApiRegister() {
  return applyDecorators(
    ApiOperation({ summary: 'Créer un compte utilisateur' }),
    ApiOkResponse({
      description: 'Inscription réussie',
      schema: {
        example: {
          statusCode: 200,
          message: 'Inscription réussie. Veuillez vérifier votre email.',
          data: {
            email: 'user@example.com',
            nextStep: 'verify_email',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Email déjà utilisé',
      schema: {
        example: {
          statusCode: 409,
          message: 'Email déjà utilisé',
        },
      },
    }),
  );
}

export function ApiLogin() {
  return applyDecorators(
    ApiOperation({ summary: "Connexion de l'utilisateur" }),
    ApiOkResponse({
      description: 'Connexion réussie',
      schema: {
        example: {
          statusCode: 200,
          message: 'Connexion réussie',
          data: {
            token: 'jwt.token.here',
            user: {
              id: 1,
              email: 'user@example.com',
              roles: ['vendeur'],
            },
          },
        },
      },
    }),
    ApiUnauthorizedResponse({
      description: 'Email non vérifié',
      schema: {
        example: {
          statusCode: 401,
          message: 'Email non vérifié !',
        },
      },
    }),
    ApiResponse({
      status: 404,
      description: 'Identifiants invalides',
      schema: {
        example: {
          statusCode: 404,
          message: 'Identifiants invalides !',
        },
      },
    }),
  );
}

export function ApiProviderLogin() {
  return applyDecorators(
    ApiOperation({ summary: "Connexion de l'utilisateur via un provider OAuth" }),
    ApiOkResponse({
      description: 'Connexion provider réussie',
      schema: {
        example: {
          statusCode: 200,
          message: 'Connexion réussie',
          data: {
            token: 'jwt.token.here',
            refreshToken: 'refresh.token.here',
            user: {
              id: 1,
              email: 'user@example.com',
              roles: ['user'],
            },
            stayConnected: true,
          },
        },
      },
    }),
    ApiUnauthorizedResponse({
      description: 'Token provider invalide ou compte refusé',
    }),
    ApiBadRequestResponse({
      description: 'Provider non supporté',
    }),
  );
}

export function ApiVerifyAccount() {
  return applyDecorators(
    ApiOperation({ summary: 'Vérification du compte par code' }),
    ApiOkResponse({
      description: 'Compte vérifié avec succès',
      schema: {
        example: {
          statusCode: 200,
          message: 'Compte vérifié avec succès ✅',
        },
      },
    }),
    ApiUnauthorizedResponse({
      description: 'Code incorrect ou expiré',
      schema: {
        example: {
          statusCode: 401,
          message: 'Code incorrect ou expiré',
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Code non conforme (validation)',
      schema: {
        example: {
          statusCode: 400,
          message: [
            'Code de vérification doit contenir entre 6 et 6 caractères',
          ],
        },
      },
    }),
  );
}

export function ApiResendVerificationCode() {
  return applyDecorators(
    ApiOperation({ summary: 'Renvoie le code de vérification par email' }),
    ApiOkResponse({
      description: 'Code renvoyé',
      schema: {
        example: {
          statusCode: 200,
          message: 'Un nouveau code de vérification a été envoyé.',
        },
      },
    }),
  );
}

export function ApiForgetPassword() {
  return applyDecorators(
    ApiOperation({ summary: 'Envoie un code de réinitialisation par email' }),
    ApiOkResponse({
      description: 'Message envoyé',
      schema: {
        example: {
          statusCode: 200,
          message:
            'Si cet email existe, un code de réinitialisation a été envoyé.',
        },
      },
    }),
  );
}

export function ApiVerifyResetCode() {
  return applyDecorators(
    ApiOperation({
      summary: 'Valide le code OTP et retourne un token de réinitialisation',
    }),
    ApiOkResponse({
      description: 'OTP validé',
      schema: {
        example: {
          statusCode: 200,
          message:
            'Code validé. Vous pouvez maintenant réinitialiser votre mot de passe.',
          data: {
            token: 'reset.jwt.token',
          },
        },
      },
    }),
    ApiUnauthorizedResponse({
      description: 'OTP incorrect ou expiré',
      schema: {
        example: {
          statusCode: 401,
          message: 'Code incorrect ou expiré.',
        },
      },
    }),
  );
}

export function ApiResetPassword() {
  return applyDecorators(
    ApiOperation({ summary: 'Réinitialise le mot de passe avec un token JWT' }),
    ApiOkResponse({
      description: 'Mot de passe réinitialisé avec succès',
      schema: {
        example: {
          statusCode: 200,
          message: 'Mot de passe réinitialisé avec succès ✅',
        },
      },
    }),
    ApiUnauthorizedResponse({
      description: 'Jeton invalide ou expiré',
      schema: {
        example: {
          statusCode: 401,
          message: 'Jeton invalide pour cette opération.',
        },
      },
    }),
  );
}
