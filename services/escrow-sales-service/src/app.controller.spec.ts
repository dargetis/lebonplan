import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { PrismaClient } from '@generated/prisma';

describe('AppController', () => {
  let appController: AppController;
  let prisma: { $queryRaw: jest.Mock };

  beforeEach(async () => {
    prisma = {
      $queryRaw: jest.fn().mockResolvedValue([1]),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: PrismaClient,
          useValue: prisma,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('getServiceInfo', () => {
    it('should return service info', () => {
      const result = appController.getServiceInfo();
      expect(result).toBeDefined();
      expect(result.id).toBe('escrow-sales-service');
      expect(result.service).toBe('escrow-sales-service');
    });
  });

  describe('getStatus', () => {
    it('should return service status', async () => {
      const result = await appController.getStatus();
      expect(result).toBeDefined();
      expect(result.status).toBe('ok');
      expect(result.service).toBe('escrow-sales-service');
    });
  });
});
