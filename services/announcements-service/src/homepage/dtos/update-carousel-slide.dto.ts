import { PartialType } from '@nestjs/swagger';
import { CreateCarouselSlideDto } from './create-carousel-slide.dto';

/**
 * Toutes les propriétés deviennent optionnelles. La cohérence métier
 * (targetType ↔ payload) est revalidée dans le service à partir du résultat fusionné.
 */
export class UpdateCarouselSlideDto extends PartialType(CreateCarouselSlideDto) {}
