import { Test, TestingModule } from '@nestjs/testing';
import { PromotionsService } from '../promotions.service';
import { PrismaClient, PromotionStatus, Promotion, PromotionType } from '@generated/prisma';
import { createMock } from '@golevelup/ts-jest';
import { CreatePromotionDto } from '../dtos/create-promotion.dto';

describe('PromotionsService', () => {
  let service: PromotionsService;
  let prisma: PrismaClient;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PromotionsService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
      ],
    }).compile();

    service = module.get(PromotionsService);
    prisma = module.get(PrismaClient);
  });

  it('should create a promotion', async () => {
    const dto: CreatePromotionDto = {
      type: PromotionType.BOOST,
      startDate: '2025-01-01',
      endDate: '2025-01-02',
      paymentId: 'pay1',
    };
    const result = { id: '1' } as Promotion;
    jest.spyOn(prisma.promotion, 'create').mockResolvedValue(result);

    await expect(service.create('ann1', dto)).resolves.toEqual(result);
    expect(prisma.promotion.create).toHaveBeenCalled();
  });

  it('should activate a promotion', async () => {
    jest
      .spyOn(prisma.promotion, 'findUnique')
      .mockResolvedValue({ id: '1' } as Promotion);
    jest
      .spyOn(prisma.promotion, 'update')
      .mockResolvedValue({
        id: '1',
        status: PromotionStatus.ACTIVE,
      } as Promotion);

    await service.activate('1');
    expect(prisma.promotion.update).toHaveBeenCalledWith({
      where: { id: '1' },
      data: { status: PromotionStatus.ACTIVE },
    });
  });

  it('should expire past promotions', async () => {
    jest.spyOn(prisma.promotion, 'updateMany').mockResolvedValue({ count: 1 });

    await service.expirePastPromotions();
    expect(prisma.promotion.updateMany).toHaveBeenCalled();
  });

  it('should activate due promotions', async () => {
    jest.spyOn(prisma.promotion, 'updateMany').mockResolvedValue({ count: 1 });

    await service.activateDuePromotions();
    expect(prisma.promotion.updateMany).toHaveBeenCalled();
  });

  it('should find active announcements of a type', async () => {
    jest
      .spyOn(prisma.announcement, 'findMany')
      .mockResolvedValue([] as any);

    await service.findActiveAnnouncements(PromotionType.BOOST);

    expect(prisma.announcement.findMany).toHaveBeenCalled();
  });
});
