import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

<<<<<<<< HEAD:services/escrow-sales-service/src/app.controller.spec.ts
  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.serviceCheck()).toBe('{ status: "ok" }');
========
  describe('status', () => {
    it('should return service status', async () => {
      const result = await appController.getStatus();
      expect(result).toBeDefined();
>>>>>>>> payments-service:services/logistics-service/src/app.controller.spec.ts
    });
  });
});
