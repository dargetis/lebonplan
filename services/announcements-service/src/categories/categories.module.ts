import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { PrismaClient } from '../generated/prisma';
import { MinioService } from '../common/minio/minio.service';

@Module({
  providers: [CategoriesService, PrismaClient, MinioService],
  controllers: [CategoriesController],
  exports: [CategoriesService],
})
export class CategoriesModule { }
