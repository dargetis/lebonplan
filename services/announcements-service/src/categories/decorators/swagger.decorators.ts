// src/categories/decorators/swagger.decorators.ts

import { applyDecorators } from '@nestjs/common';
import {
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

export function ApiCreateCategory() {
  return applyDecorators(
    ApiOperation({ summary: 'Créer une catégorie' }),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'Électronique' },
          description: {
            type: 'string',
            example: 'Catégorie pour les produits électroniques',
          },
          parentId: {
            type: 'string',
            example: '60d0fe4f5311236168a109ca',
            description: 'ID MongoDB de la catégorie parente (facultatif)',
          },
          image: {
            type: 'string',
            format: 'binary',
            description: 'Image de la catégorie',
          },
        },
      },
    }),
    ApiOkResponse({
      description: 'Catégorie créée avec succès',
      schema: {
        example: {
          statusCode: 200,
          message: 'Catégorie créée avec succès',
          data: {
            id: 'abc123',
            name: 'Électronique',
            description: 'Catégorie pour les produits électroniques',
            image: 'https://minio.lebonplan.cm/categories/image.jpg',
            parentId: null,
            createdAt: '2025-05-29T20:10:00.000Z',
            updatedAt: '2025-05-29T20:10:00.000Z',
          },
        },
      },
    }),
  );
}

export function ApiGetAllCategories() {
  return applyDecorators(
    ApiOperation({ summary: 'Lister toutes les catégories' }),
    ApiOkResponse({
      description: 'Arbre des catégories',
    }),
  );
}

export function ApiGetCategory() {
  return applyDecorators(
    ApiOperation({ summary: 'Obtenir une catégorie par ID' }),
    ApiParam({ name: 'id', description: 'ID de la catégorie' }),
    ApiOkResponse({
      description: 'Catégorie avec sa hiérarchie parentale',
    }),
  );
}

export function ApiUpdateCategory() {
  return applyDecorators(
    ApiOperation({ summary: 'Mettre à jour une catégorie' }),
    ApiParam({ name: 'id', description: 'ID de la catégorie à mettre à jour' }),
    ApiOkResponse({ description: 'Catégorie mise à jour' }),
  );
}

export function ApiDeleteCategory() {
  return applyDecorators(
    ApiOperation({ summary: 'Supprimer une catégorie' }),
    ApiParam({ name: 'id', description: 'ID de la catégorie à supprimer' }),
    ApiOkResponse({ description: 'Catégorie supprimée' }),
  );
}

export function ApiGetSubcategories() {
  return applyDecorators(
    ApiOperation({ summary: 'Obtenir les sous-catégories' }),
    ApiParam({ name: 'parentId', description: 'ID de la catégorie parent' }),
    ApiOkResponse({ description: 'Liste des sous-catégories' }),
  );
}

export function ApiSelectCategories() {
  return applyDecorators(
    ApiOperation({
      summary: 'Lister les catégories simples pour sélection',
      description:
        'Liste uniquement les catégories sans sous-catégories pour utilisation dans les formulaires (ex: création d’annonce)',
    }),
    ApiQuery({
      name: 'keyword',
      required: false,
      description: 'Mot-clé pour filtrer par nom de catégorie',
      example: 'téléphone',
    }),
    ApiQuery({
      name: 'limit',
      required: false,
      description: 'Nombre maximum de résultats à retourner',
      example: 10,
    }),
    ApiOkResponse({
      description: 'Liste des catégories filtrées avec id et nom',
      schema: {
        example: [
          { id: '60d0fe4f5311236168a109ca', name: 'Téléphones' },
          { id: '60d0fe4f5311236168a109cb', name: 'Ordinateurs' },
        ],
      },
    }),
  );
}
