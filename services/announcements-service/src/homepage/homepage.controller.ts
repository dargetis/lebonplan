import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { HomepageService } from './homepage.service';
import { CarouselSlideResponseDto } from './dtos/carousel-slide-response.dto';
import { HomepageResponseDto } from './dtos/homepage-response.dto';
import { HomepageSectionsResponseDto } from './dtos/homepage-sections-response.dto';
import { apiResponse } from '../common/responses/api-response.util';

/**
 * Endpoints publics consommés par la home (Next.js).
 * Aucun token requis : `@Public()` désactive `AuthGuard` global.
 */
@ApiTags('Homepage')
@Controller('homepage')
@Public()
export class HomepageController {
  constructor(private readonly service: HomepageService) {}

  @Get()
  @ApiOperation({
    summary:
      'Données agrégées pour la homepage (carousel + catégories populaires + annonces vedettes + promotions). 1 seul appel.',
  })
  @ApiOkResponse({ type: HomepageResponseDto })
  async getHomepage() {
    const data = await this.service.getHomepage();
    return apiResponse({ data, message: 'Homepage chargée' });
  }

  @Get('sections')
  @ApiOperation({
    summary:
      'Toutes les sections de la homepage SAUF le carousel : catégories populaires, produits recommandés, produits à parcourir. Optimisé pour le pré-chargement SSR Next.js.',
  })
  @ApiOkResponse({ type: HomepageSectionsResponseDto })
  async getHomepageSections() {
    const data = await this.service.getHomepageSections();
    return apiResponse({ data, message: 'Sections homepage chargées' });
  }

  @Get('carousel')
  @ApiOperation({ summary: 'Slides actives du carousel uniquement.' })
  @ApiOkResponse({ type: [CarouselSlideResponseDto] })
  async getCarousel() {
    const data = await this.service.getPublicCarousel();
    return apiResponse({ data, message: 'Carousel chargé' });
  }
}
