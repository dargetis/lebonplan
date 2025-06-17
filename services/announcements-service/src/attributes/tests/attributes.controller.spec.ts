import { Test, TestingModule } from '@nestjs/testing';
import { AttributesController } from '../attributes.controller';
import { AttributesService } from '../attributes.service';
import { PrismaClient } from '../generated/prisma';
import { createMock } from '@golevelup/ts-jest';

describe('AttributesController', () => {
  let controller: AttributesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AttributesController],
      providers: [
        AttributesService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
      ],
    }).compile();

    controller = module.get<AttributesController>(AttributesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
