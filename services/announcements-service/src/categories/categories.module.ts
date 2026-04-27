import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { PrismaClient } from '@generated/prisma';

@Module({
  providers: [CategoriesService, PrismaClient],
  controllers: [CategoriesController],
  exports: [CategoriesService],
})
export class CategoriesModule { }
