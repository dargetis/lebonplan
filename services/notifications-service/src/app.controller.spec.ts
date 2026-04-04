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

  describe('getHome', () => {
    it('should return service info', () => {
      const result = appController.getHome();

      expect(result).toBeDefined();
      expect(result.id).toBe('notifications-service');
      expect(result.service).toBe('notifications-service');
      expect(result.healthEndpoint).toBeDefined();
    });
  });

  describe('serviceCheck', () => {
    it('should return ok status', () => {
      expect(appController.serviceCheck()).toEqual({ status: 'ok' });
    });
  });
});
