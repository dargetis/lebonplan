import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsService } from '../reviews.service';
import { PrismaService } from '../../prisma.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prisma: Record<string, any>;

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn(), update: jest.fn() },
      review: {
        upsert: jest.fn(),
        aggregate: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
      },
      $transaction: jest.fn().mockImplementation((cb: any[]) => Promise.all(cb.map((fn) => fn()))),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [ReviewsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
  });

  it('throws when seller rates himself', async () => {
    await expect(service.rateSeller(1, 1, { score: 5 })).rejects.toThrow(ForbiddenException);
  });

  it('throws when seller not found', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.rateSeller(1, 2, { score: 5 })).rejects.toThrow(NotFoundException);
  });

  it('rates seller successfully', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 1 });
    prisma.review.upsert.mockResolvedValue({});
    prisma.review.aggregate.mockResolvedValue({ _sum: { score: 5 } });
    prisma.review.count.mockResolvedValue(1);

    const res = await service.rateSeller(1, 2, { score: 4 });
    expect(prisma.review.upsert).toHaveBeenCalled();
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { rate: 5, rateCount: 1 },
    });
    expect(res.rate).toBe(5);
  });

  it('getReviewsForSeller calls prisma', async () => {
    await service.getReviewsForSeller(1);
    expect(prisma.review.findMany).toHaveBeenCalled();
  });

  it('getReviewsByUser calls prisma', async () => {
    await service.getReviewsByUser(2);
    expect(prisma.review.findMany).toHaveBeenCalled();
  });
});
