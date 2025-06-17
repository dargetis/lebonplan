// src/categories/categories.controller.ts

import {
  Controller,
  Get,
  Param,
  Post,
  Body,
  Patch,
  Delete,
  UploadedFile,
  UseInterceptors, Query,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dtos/create-category.dto';
import { UpdateCategoryDto } from './dtos/update-category.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiCreateCategory,
  ApiDeleteCategory,
  ApiGetAllCategories,
  ApiGetCategory,
  ApiGetSubcategories, ApiSelectCategories,
} from './decorators/swagger.decorators';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image'))
  @ApiCreateCategory()
  create(
    @Body() dto: CreateCategoryDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.categoriesService.create(dto, file);
  }

  @Get()
  @ApiGetAllCategories()
  list() {
    return this.categoriesService.list();
  }

  @Get('select')
  @ApiSelectCategories()
  getFlatCategories(
    @Query('keyword') keyword?: string,
    @Query('limit') limit?: string,
  ) {
    return this.categoriesService.listFlatCategories(
      keyword,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Get(':id')
  @ApiGetCategory()
  get(@Param('id') id: string) {
    return this.categoriesService.getOne(id);
  }

  @Patch(':id')
  @ApiGetCategory()
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoriesService.update(id, dto);
  }

  @Delete(':id')
  @ApiDeleteCategory()
  remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }

  @Get('parent/:parentId')
  @ApiGetSubcategories()
  getSubcategories(@Param('parentId') parentId: string) {
    return this.categoriesService.getSubcategories(parentId);
  }
}
