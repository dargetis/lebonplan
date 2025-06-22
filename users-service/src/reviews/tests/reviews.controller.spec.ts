import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsController } from '../reviews.controller';
import { ReviewsService } from '../reviews.service';

describe('ReviewsController', () => {
  let controller: ReviewsController;
  let service: ReviewsService;

  beforeEach(async () => {
    service = {
      rateSeller: jest.fn(),
      getReviewsForSeller: jest.fn(),
      getReviewsByUser: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [{ provide: ReviewsService, useValue: service }],
    }).compile();

    controller = module.get<ReviewsController>(ReviewsController);
  });

  it('rates seller', async () => {
    await controller.rateSeller(2 as any, { id: 1 } as any, { score: 5 } as any);
    expect(service.rateSeller).toHaveBeenCalledWith(2, 1, { score: 5 });
  });

  it('gets reviews for seller', async () => {
    await controller.getReviewsForSeller(3 as any);
    expect(service.getReviewsForSeller).toHaveBeenCalledWith(3);
  });

  it('gets my reviews', async () => {
    await controller.getMyReviews({ id: 4 } as any);
    expect(service.getReviewsByUser).toHaveBeenCalledWith(4);
  });
});
