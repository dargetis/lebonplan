import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from '../users.controller';
import { UsersService } from '../users.service';
import { PrismaService } from '../../prisma.service';
import { createMock } from '@golevelup/ts-jest';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { STORAGE } from '@lebonplan/shared-storage';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        UsersService,
        { provide: PrismaService, useValue: createMock<PrismaService>() },
        { provide: KafkaProducerService, useValue: createMock<KafkaProducerService>() },
        {
          provide: STORAGE,
          useValue: {
            disk: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
