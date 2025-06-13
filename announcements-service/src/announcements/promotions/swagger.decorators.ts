import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiOkResponse,
} from '@nestjs/swagger';
import { CreatePromotionDto } from './dtos/create-promotion.dto';

export function ApiCreatePromotion() {
  return applyDecorators(
    ApiOperation({ summary: 'Créer une promotion' }),
    ApiParam({ name: 'id', description: "ID de l'annonce" }),
    ApiBody({ type: CreatePromotionDto }),
    ApiOkResponse({ description: 'Promotion créée' }),
  );
}

export function ApiActivatePromotion() {
  return applyDecorators(
    ApiOperation({ summary: 'Activer une promotion' }),
    ApiParam({ name: 'promotionId', description: 'ID de la promotion' }),
    ApiOkResponse({ description: 'Promotion activée' }),
  );
}

export function ApiCancelPromotion() {
  return applyDecorators(
    ApiOperation({ summary: 'Annuler une promotion' }),
    ApiParam({ name: 'promotionId', description: 'ID de la promotion' }),
    ApiOkResponse({ description: 'Promotion annulée' }),
  );
}

export function ApiListPromotions() {
  return applyDecorators(
    ApiOperation({ summary: "Lister les promotions d'une annonce" }),
    ApiParam({ name: 'id', description: "ID de l'annonce" }),
    ApiOkResponse({ description: 'Liste des promotions' }),
  );
}
