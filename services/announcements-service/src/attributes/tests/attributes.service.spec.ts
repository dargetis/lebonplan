import { Test, TestingModule } from '@nestjs/testing';
import { AttributesService } from '../attributes.service';
import { PrismaClient } from '../generated/prisma';
import { createMock } from '@golevelup/ts-jest';

describe('AttributesService', () => {
  let service: AttributesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttributesService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
      ],
    }).compile();

    service = module.get<AttributesService>(AttributesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
