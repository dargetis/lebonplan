import { applyDecorators } from '@nestjs/common';
import {
  ApiOperation,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiConsumes,
  ApiBody,
  ApiQuery,
  ApiExtraModels,
  getSchemaPath,
  ApiParam,
} from '@nestjs/swagger';
import { CreateAnnouncementDto } from '../dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from '../dtos/update-announcement.dto';
import { PromotionType } from '@generated/prisma';

// Helper to reference examples quickly
const PAGINATION = {
  page: 1,
  limit: 10,
};

export function ApiSearchAnnouncements() {
  return applyDecorators(
    ApiOperation({ summary: 'Recherche plein‑texte' }),
    ApiOkResponse({
      description: 'Liste paginée des annonces correspondant au mot‑clé',
      schema: {
        example: {
          results: [
            {
              id: '6837e2433d75d8298e08a407',
              title: 'iPhone 14 Pro',
              description:
                'Téléphone en excellent état, vendu avec accessoires.',
              about: ['Utilisé 3 mois', 'Aucune rayure'],
              price: 100000,
              discount: 0,
              stockQuantity: 1,
              condition: 'Neuf',
              conditionRate: 4.5,
              tags: ['neuf', 'smartphone'],
              images: [
                'https://minio.lebonplan.cm/announcements/file1.jpg',
                'https://minio.lebonplan.cm/announcements/file2.jpg',
              ],
              rate: 0,
              rateCount: 0,
              viewCount: 0,
              interactionCount: 0,
              cartCount: 0,
              city: 'Paris',
              district: 'Le Marais',
              categoryId: '68270db20d6a9f429ee79ffd',
              brand: 'Samsung',
              sellerId: 1,
              sellerUsername: 'user_2gqws1phid',
              sellerRate: null,
              createdAt: '2025-05-29T04:27:47.604Z',
              updatedAt: '2025-05-29T04:27:47.604Z',
              category: {
                id: '68270db20d6a9f429ee79ffd',
                name: 'Électronique',
                parentId: null,
                createdAt: '2025-05-16T10:04:34.947Z',
                updatedAt: '2025-05-16T10:04:34.947Z',
              },
              isFavorite: false,
            },
          ],
          page: 1,
          limit: 10,
          total: 2,
          totalPages: 1,
        },
      },
    }),
  );
}

export function ApiCreateAnnouncement() {
  return applyDecorators(
    ApiOperation({ summary: 'Créer une annonce' }),
    ApiConsumes('multipart/form-data'),
    ApiExtraModels(CreateAnnouncementDto),
    ApiBody({
      schema: {
        allOf: [
          { $ref: getSchemaPath(CreateAnnouncementDto) },
          {
            type: 'object',
            required: ['images'],
            properties: {
              images: {
                type: 'array',
                items: { type: 'string', format: 'binary' },
                description: '1 à 5 fichiers image',
              },
            },
          },
        ],
      },
    }),
    ApiCreatedResponse({
      description: 'Annonce créée',
      schema: {
        example: {
          id: 'a1',
          message: 'Annonce créée avec succès',
        },
      },
    }),
  );
}

export function ApiGetAnnouncement() {
  return applyDecorators(
    ApiOperation({ summary: 'Lire une annonce' }),
    ApiParam({ name: 'id', description: "ID de l'annonce" }),
    ApiOkResponse({
      description: 'Détails complets de l’annonce',
      schema: {
        example: {
          id: 'a1',
          title: 'iPhone 13 Pro',
          description: 'État neuf, 256 Go',
          price: 450000,
          views: 10,
          activePromotionTypes: ['SPONSOR'],
        },
      },
    }),
  );
}

export function ApiGetBatchAnnouncements() {
  return applyDecorators(
    ApiOperation({ summary: 'Récupérer plusieurs annonces par leurs IDs (batch)' }),
    ApiQuery({
      name: 'ids',
      required: true,
      type: [String],
      description: 'Liste des IDs des annonces (1 à 100 IDs). Peut être passé comme query string ?ids=id1,id2,id3',
      example: ['60d0fe4f5311236168a109ca', '60d0fe4f5311236168a109cb'],
    }),
    ApiOkResponse({
      description: 'Tableau des annonces trouvées',
      schema: {
        example: {
          statusCode: 200,
          message: 'Annonces récupérées avec succès',
          data: [
            {
              id: '60d0fe4f5311236168a109ca',
              title: 'iPhone 14 Pro',
              description: 'Téléphone en excellent état...',
              price: 1000,
              depositAddressId: 'addr-uuid-123',
              preferredRelayPointIds: ['rp-bessengue-uuid'],
              hasActivePromotion: false,
              activePromotionTypes: [],
            },
          ],
        },
      },
    }),
  );
}

export function ApiAddImages() {
  return applyDecorators(
    ApiOperation({ summary: 'Ajouter des images' }),
    ApiParam({ name: 'id', description: "ID de l'annonce" }),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        required: ['images'],
        properties: {
          images: {
            type: 'array',
            items: { type: 'string', format: 'binary' },
          },
        },
      },
    }),
    ApiOkResponse({ description: 'Images ajoutées' }),
  );
}

export function ApiUpdateAnnouncement() {
  return applyDecorators(
    ApiOperation({ summary: 'Mettre à jour une annonce' }),
    ApiParam({ name: 'id' }),
    ApiBody({ type: UpdateAnnouncementDto }),
    ApiOkResponse({ description: 'Annonce mise à jour' }),
  );
}

export function ApiDeleteAnnouncement() {
  return applyDecorators(
    ApiOperation({ summary: 'Supprimer une annonce' }),
    ApiParam({ name: 'id' }),
    ApiOkResponse({ description: 'Annonce supprimée' }),
  );
}

export function ApiListAnnouncements() {
  return applyDecorators(
    ApiOperation({ summary: 'Lister annonces (recherche avancée)' }),
    ApiOkResponse({
      description: 'Liste paginée des annonces avec favori',
      schema: {
        example: {
          results: [
            {
              id: '6842e7e23827a27db042edad',
              title: 'iPhone 15 Pro',
              description: 'Téléphone en excellent état...',
              price: 1000,
              discount: 10,
              condition: 'Neuf',
              stockQuantity: 5,
              tags: ['neuf', 'smartphone'],
              images: ['https://...'],
              rate: 0,
              rateCount: 0,
              conditionRate: 4.5,
              seller: {
                id: 52,
                username: 'user_8j8ibu9m6k',
                email: 'darlinteuma2@gmail.com',
                rate: null,
                rateCount: null,
                profilePicture: null,
              },
              city: 'Paris',
              district: 'Le Marais',
              categoryId: '67d16bf5209a4c6492072d71',
              category: {
                id: '67d16bf5209a4c6492072d71',
                name: 'Informatique',
              },
              isFavorite: false,
              activePromotionTypes: ['SPONSOR'],
              createdAt: '2025-06-06T13:06:42.628Z',
              updatedAt: '2025-06-06T13:06:42.628Z',
            },
          ],
          page: 1,
          limit: 10,
          total: 14,
          totalPages: 2,
        },
      },
    }),
  );
}

export function ApiUpdatePrice() {
  return applyDecorators(
    ApiOperation({ summary: 'Changer le prix' }),
    ApiParam({ name: 'id' }),
    ApiBody({ schema: { example: { newPrice: 123000 } } }),
    ApiOkResponse({ description: 'Prix mis à jour' }),
  );
}

export function ApiIncrementView() {
  return applyDecorators(
    ApiOperation({ summary: 'Incrémenter compteur de vues' }),
    ApiParam({ name: 'id' }),
    ApiOkResponse({ description: 'Vue +1' }),
  );
}

export function ApiIncrementInteraction() {
  return applyDecorators(
    ApiOperation({ summary: 'Incrémenter compteur d’interactions' }),
    ApiParam({ name: 'id' }),
    ApiOkResponse({ description: 'Interaction +1' }),
  );
}

export function ApiToggleFavorite() {
  return applyDecorators(
    ApiOperation({ summary: 'Ajouter ou retirer une annonce des favoris' }),
    ApiParam({ name: 'announcementId', description: 'ID Mongo de l’annonce' }),
    ApiOkResponse({
      description:
        'État actuel du favori après action (true = favori, false = retiré)',
      schema: {
        example: {
          statusCode: 200,
          message: 'Annonce ajoutée aux favoris',
          data: {
            isFavorite: true,
          },
        },
      },
    }),
  );
}

export function ApiRecommendedAnnouncements() {
  return applyDecorators(
    ApiOperation({ summary: 'Annonces les plus populaires' }),
    ApiOkResponse({
      description: 'Top annonces classées par interactions',
      schema: {
        example: [
          {
            id: '6837e2433d75d8298e08a407',
            title: 'iPhone 14 Pro',
            interactionCount: 15,
            category: { id: '68270db20d6a9f429ee79ffd', name: 'Électronique' },
            isFavorite: false,
          },
        ],
      },
    }),
  );
}

export function ApiPromotedAnnouncements() {
  return applyDecorators(
    ApiOperation({ summary: 'Annonces avec promotion active' }),
    ApiQuery({ name: 'type', enum: PromotionType, required: true }),
    ApiOkResponse({ description: 'Liste des annonces promues' }),
  );
}

export function ApiCalculateCommission() {
  return applyDecorators(
    ApiOperation({ summary: 'Calculer la commission d\'une annonce' }),
    ApiQuery({ name: 'amount', type: 'number', description: 'Montant de l\'annonce', example: 15000 }),
    ApiQuery({ name: 'categoryId', type: 'string', description: 'ID de la catégorie (optionnel)', required: false }),
    ApiOkResponse({
      description: 'Détails du calcul de commission',
      schema: {
        example: {
          amount: 15000,
          categoryId: '507f1f77bcf86cd799439011',
          tier: {
            min: 10001,
            max: 25000,
            percentage: 6.5,
          },
          commission: 975,
          commissionPercentage: 6.5,
        },
      },
    }),
  );
}

export function ApiCalculatePriceDisplay() {
  return applyDecorators(
    ApiOperation({ summary: 'Calculer le prix d\'affichage d\'une annonce' }),
    ApiQuery({ name: 'price', type: 'number', description: 'Prix original de l\'annonce', example: 100000 }),
    ApiQuery({ name: 'discount', type: 'number', description: 'Montant de la remise appliquée', example: 0, required: false }),
    ApiQuery({ name: 'priceDisplayMode', type: 'string', description: 'Mode d\'affichage', example: 'with_commission', required: false }),
    ApiQuery({ name: 'categoryId', type: 'string', description: 'ID de la catégorie (optionnel)', required: false }),
    ApiOkResponse({
      description: 'Résultat du calcul du prix d\'affichage',
      schema: {
        example: {
          displayPrice: 104800,
          finalPrice: 104800,
          sellerReceives: 100000,
          commission: 4800,
          commissionPercentage: 4.8,
          inputPrice: 100000,
          inputDiscountAmount: 0,
          originalPrice: 100000,
          discountedInputPrice: 100000,
          originalDisplayPrice: 104800,
          displayDiscountAmount: 0,
          discountPercentage: 0,
          discount: 0,
          priceDisplayMode: 'without_commission',
        },
      },
    }),
  );
}
