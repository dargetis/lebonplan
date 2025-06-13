import { Test, TestingModule } from '@nestjs/testing';
import { PromotionExpirationTask } from '../promotion-expiration.task';
import { PromotionsService } from '../promotions.service';
import { createMock } from '@golevelup/ts-jest';

describe('PromotionExpirationTask', () => {
  let task: PromotionExpirationTask;
  let service: PromotionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PromotionExpirationTask,
        {
          provide: PromotionsService,
          useValue: createMock<PromotionsService>(),
        },
      ],
    }).compile();

    task = module.get(PromotionExpirationTask);
    service = module.get(PromotionsService);
  });

  it('should call expirePastPromotions on cron', () => {
    jest
      .spyOn(service, 'expirePastPromotions')
      .mockResolvedValue({ count: 1 } as any);
    task.handleCron();
    expect(service.expirePastPromotions).toHaveBeenCalled();
  });
});
