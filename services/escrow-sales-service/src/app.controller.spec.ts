import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('getServiceInfo', () => {
    it('should return service info', () => {
      const result = appController.getServiceInfo();
      expect(result).toBeDefined();
      expect(result.status).toBe('ok');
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
