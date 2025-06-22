import { applyDecorators } from '@nestjs/common';
import {
  ApiOperation,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';

export function ApiRateSeller() {
  return applyDecorators(
    ApiBearerAuth('access-token'),
    ApiOperation({ summary: 'Noter un vendeur (score et commentaire)' }),
    ApiParam({
      name: 'sellerId',
      type: Number,
      description: 'Identifiant du vendeur à noter',
    }),
    ApiCreatedResponse({
      description: 'Avis enregistré avec succès',
      schema: {
        example: {
          message: 'Evaluation enregistrée avec succès',
          rate: 4.5,
          rateCount: 10,
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Données invalides ou requête incorrecte',
    }),
  );
}

export function ApiGetReviewsForSeller() {
  return applyDecorators(
    ApiOperation({ summary: "Voir les avis d'un vendeur" }),
    ApiParam({
      name: 'sellerId',
      type: Number,
      description: 'Identifiant du vendeur',
    }),
    ApiOkResponse({
      description: 'Liste des avis pour un vendeur',
      schema: {
        example: [
          {
            id: 1,
            score: 4,
            comment: 'Excellent vendeur',
            createdAt: '2025-06-06T00:00:00.000Z',
            reviewer: {
              id: 12,
              username: 'johndoe',
              profilePicture: 'https://cdn.site.com/avatar.jpg',
            },
          },
        ],
      },
    }),
  );
}

export function ApiGetMyReviews() {
  return applyDecorators(
    ApiBearerAuth('access-token'),
    ApiOperation({ summary: 'Voir mes avis donnés' }),
    ApiOkResponse({
      description: 'Liste des avis donnés par le reviewer connecté',
      schema: {
        example: [
          {
            id: 2,
            score: 5,
            comment: 'Service impeccable',
            createdAt: '2025-06-06T00:00:00.000Z',
            seller: {
              id: 22,
              username: 'storemax',
              profilePicture: 'https://cdn.site.com/avatar2.jpg',
            },
          },
        ],
      },
    }),
  );
}
