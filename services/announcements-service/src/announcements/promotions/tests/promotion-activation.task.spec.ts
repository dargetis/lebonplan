import { Test, TestingModule } from '@nestjs/testing';
import { PromotionActivationTask } from '../promotion-activation.task';
import { PromotionsService } from '../promotions.service';
import { createMock } from '@golevelup/ts-jest';

describe('PromotionActivationTask', () => {
  let task: PromotionActivationTask;
  let service: PromotionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PromotionActivationTask,
        {
          provide: PromotionsService,
          useValue: createMock<PromotionsService>(),
        },
      ],
    }).compile();

    task = module.get(PromotionActivationTask);
    service = module.get(PromotionsService);
  });

  it('should call activateDuePromotions on cron', () => {
    jest
      .spyOn(service, 'activateDuePromotions')
      .mockResolvedValue({ count: 1 } as any);
    task.handleCron();
    expect(service.activateDuePromotions).toHaveBeenCalled();
  });
});
