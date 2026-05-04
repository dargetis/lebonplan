import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '@lebonplan/shared-auth';
import { HomepageService } from './homepage.service';
import { CreateCarouselSlideDto } from './dtos/create-carousel-slide.dto';
import { UpdateCarouselSlideDto } from './dtos/update-carousel-slide.dto';
import { ReorderCarouselSlidesDto } from './dtos/reorder-carousel-slides.dto';
import { CarouselSlideResponseDto } from './dtos/carousel-slide-response.dto';
import { apiResponse } from '../common/responses/api-response.util';

type CarouselSlideFiles = {
  image?: Express.Multer.File[];
  mobileImage?: Express.Multer.File[];
  backgroundImage?: Express.Multer.File[];
};

/**
 * Endpoints admin du carousel.
 *
 * - `AuthGuard` + `RolesGuard` sont déjà déclarés en APP_GUARD (cf. SharedModule),
 *   donc tout ce qui n'est pas marqué `@Public()` exige un token.
 * - Le décorateur `@Roles('admin')` au niveau du contrôleur restreint à l'admin.
 */
@ApiTags('Homepage Admin')
@ApiBearerAuth('access-token')
@Controller('admin/homepage/carousel')
@Roles('admin')
export class HomepageAdminController {
  constructor(private readonly service: HomepageService) {}

  @Post()
  @ApiOperation({ summary: 'Crée une slide.' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['targetType', 'image'],
      properties: {
        title: { type: 'string', maxLength: 120 },
        subtitle: { type: 'string', maxLength: 200 },
        description: { type: 'string', maxLength: 500 },
        image: { type: 'string', format: 'binary' },
        mobileImage: { type: 'string', format: 'binary' },
        backgroundImage: { type: 'string', format: 'binary' },
        displayOrder: { type: 'integer', minimum: 0, default: 0 },
        isActive: { type: 'boolean', default: true },
        targetType: { type: 'string', enum: ['NONE', 'ANNOUNCEMENT', 'ANNOUNCEMENTS', 'PROMOTION', 'CATEGORY', 'EXTERNAL_URL'] },
        announcementIds: { type: 'array', items: { type: 'string' } },
        promotionId: { type: 'string' },
        categoryId: { type: 'string' },
        externalUrl: { type: 'string' },
        startsAt: { type: 'string', format: 'date-time' },
        endsAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'image', maxCount: 1 },
      { name: 'mobileImage', maxCount: 1 },
      { name: 'backgroundImage', maxCount: 1 },
    ]),
  )
  @ApiOkResponse({ type: CarouselSlideResponseDto })
  async create(
    @Body() dto: CreateCarouselSlideDto,
    @UploadedFiles() files?: CarouselSlideFiles,
  ) {
    const data = await this.service.createSlide(dto, files);
    return apiResponse({ data, message: 'Slide créée', statusCode: HttpStatus.CREATED });
  }

  @Get()
  @ApiOperation({ summary: 'Liste toutes les slides (actives ET inactives).' })
  @ApiOkResponse({ type: [CarouselSlideResponseDto] })
  async list() {
    const data = await this.service.listSlides();
    return apiResponse({ data, message: 'Liste des slides' });
  }

  // NB: Cette route doit être déclarée AVANT `:id` pour que Nest ne la capture pas comme paramètre.
  @Patch('reorder')
  @ApiOperation({ summary: 'Réordonne plusieurs slides en une seule requête.' })
  @ApiOkResponse({ type: [CarouselSlideResponseDto] })
  async reorder(@Body() dto: ReorderCarouselSlidesDto) {
    const data = await this.service.reorderSlides(dto);
    return apiResponse({ data, message: 'Carousel réordonné' });
  }

  @Get(':id')
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: CarouselSlideResponseDto })
  async getById(@Param('id') id: string) {
    const data = await this.service.getSlideById(id);
    return apiResponse({ data, message: 'Slide récupérée' });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Met à jour une slide.' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string', maxLength: 120 },
        subtitle: { type: 'string', maxLength: 200 },
        description: { type: 'string', maxLength: 500 },
        image: { type: 'string', format: 'binary' },
        mobileImage: { type: 'string', format: 'binary' },
        backgroundImage: { type: 'string', format: 'binary' },
        imageUrl: { type: 'string' },
        mobileImageUrl: { type: 'string' },
        backgroundImageUrl: { type: 'string' },
        displayOrder: { type: 'integer', minimum: 0 },
        isActive: { type: 'boolean' },
        targetType: { type: 'string', enum: ['NONE', 'ANNOUNCEMENT', 'ANNOUNCEMENTS', 'PROMOTION', 'CATEGORY', 'EXTERNAL_URL'] },
        announcementIds: { type: 'array', items: { type: 'string' } },
        promotionId: { type: 'string' },
        categoryId: { type: 'string' },
        externalUrl: { type: 'string' },
        startsAt: { type: 'string', format: 'date-time' },
        endsAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'image', maxCount: 1 },
      { name: 'mobileImage', maxCount: 1 },
      { name: 'backgroundImage', maxCount: 1 },
    ]),
  )
  @ApiOkResponse({ type: CarouselSlideResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCarouselSlideDto,
    @UploadedFiles() files?: CarouselSlideFiles,
  ) {
    const data = await this.service.updateSlide(id, dto, files);
    return apiResponse({ data, message: 'Slide mise à jour' });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprime une slide.' })
  async remove(@Param('id') id: string) {
    await this.service.deleteSlide(id);
  }

  @Patch(':id/activate')
  @ApiOperation({ summary: 'Active une slide.' })
  @ApiOkResponse({ type: CarouselSlideResponseDto })
  async activate(@Param('id') id: string) {
    const data = await this.service.setActive(id, true);
    return apiResponse({ data, message: 'Slide activée' });
  }

  @Patch(':id/deactivate')
  @ApiOperation({ summary: 'Désactive une slide.' })
  @ApiOkResponse({ type: CarouselSlideResponseDto })
  async deactivate(@Param('id') id: string) {
    const data = await this.service.setActive(id, false);
    return apiResponse({ data, message: 'Slide désactivée' });
  }
}
