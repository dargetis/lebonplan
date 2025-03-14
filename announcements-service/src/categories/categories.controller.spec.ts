import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from './categories.controller';
import {CategoriesService} from "./categories.service";
import {PrismaClient} from "@prisma/client";
import {createMock} from "@golevelup/ts-jest";

describe('CategoriesController', () => {
  let controller: CategoriesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        CategoriesService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
      ],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
