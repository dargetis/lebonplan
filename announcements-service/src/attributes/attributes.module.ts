// src/attributes/attributes.module.ts
import { Module } from '@nestjs/common';
import { AttributesService } from './attributes.service';
import { AttributesController } from './attributes.controller';
import { PrismaClient } from '@prisma/client';

@Module({
  controllers: [AttributesController],
  providers: [AttributesService, PrismaClient],
  exports: [AttributesService],
})
export class AttributesModule { }
