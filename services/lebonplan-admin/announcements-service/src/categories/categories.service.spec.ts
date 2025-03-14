import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from './categories.service';
import {PrismaClient} from "@prisma/client";
import {createMock} from "@golevelup/ts-jest";

describe('CategoriesService', () => {
  let service: CategoriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
