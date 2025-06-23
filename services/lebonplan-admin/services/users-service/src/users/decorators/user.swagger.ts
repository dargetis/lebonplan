import { applyDecorators } from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiBody,
  ApiOkResponse,
} from '@nestjs/swagger';
import { RateSellerDto } from '../dto/rate-seller.dto';

export function ApiRateSeller() {
  return applyDecorators(
    ApiOperation({ summary: 'Évaluer un vendeur' }),
    ApiParam({ name: 'id', description: 'ID du vendeur' }),
    ApiBody({ type: RateSellerDto }),
    ApiOkResponse({
      description: 'Nouveau taux de l’utilisateur',
      schema: {
        example: {
          rate: 4.67,
          rateCount: 12,
        },
      },
    }),
  );
}
