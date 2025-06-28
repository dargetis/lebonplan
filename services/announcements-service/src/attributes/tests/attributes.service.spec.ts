import { Test, TestingModule } from '@nestjs/testing';
import { AttributesService } from '../attributes.service';
import { PrismaClient } from '../generated/prisma';
import { createMock } from '@golevelup/ts-jest';

describe('AttributesService', () => {
  let service: AttributesService;
  let prisma: Record<string, any>;

  beforeEach(async () => {
    prisma = {
      attribute: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttributesService,
        { provide: PrismaClient, useValue: prisma },
      ],
    }).compile();

    service = module.get<AttributesService>(AttributesService);
  });

  it('creates an attribute', async () => {
    prisma.attribute.create.mockResolvedValue({ id: '1' });
    await service.create({ name: 'n', value: 'v', announcementId: 'a' });
    expect(prisma.attribute.create).toHaveBeenCalled();
  });

  it('gets all by announcement', async () => {
    await service.getAllByAnnouncement('a');
    expect(prisma.attribute.findMany).toHaveBeenCalledWith({ where: { announcementId: 'a' } });
  });

  it('updates existing attribute', async () => {
    prisma.attribute.findUnique.mockResolvedValue({ id: '1' });
    prisma.attribute.update.mockResolvedValue({});
    await service.update('1', { name: 'n' });
    expect(prisma.attribute.update).toHaveBeenCalled();
  });

  it('throws when updating missing attribute', async () => {
    prisma.attribute.findUnique.mockResolvedValue(null);
    await expect(service.update('1', { name: 'x' })).rejects.toThrow('Attribute 1 not found');
  });

  it('removes attribute', async () => {
    prisma.attribute.findUnique.mockResolvedValue({ id: '1' });
    await service.remove('1');
    expect(prisma.attribute.delete).toHaveBeenCalledWith({ where: { id: '1' } });
  });

  it('throws when removing missing attribute', async () => {
    prisma.attribute.findUnique.mockResolvedValue(null);
    await expect(service.remove('1')).rejects.toThrow('Attribute 1 not found');
  });
});
