import { Test, TestingModule } from '@nestjs/testing';
import { AttributesController } from '../attributes.controller';
import { AttributesService } from '../attributes.service';

describe('AttributesController', () => {
  let controller: AttributesController;
  let service: AttributesService;

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      getAllByAnnouncement: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AttributesController],
      providers: [{ provide: AttributesService, useValue: service }],
    }).compile();

    controller = module.get<AttributesController>(AttributesController);
  });

  it('creates attribute', async () => {
    const dto = { name: 'n', value: 'v', announcementId: 'a' };
    await controller.create(dto as any);
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('gets by announcement', async () => {
    await controller.getByAnnouncement('a');
    expect(service.getAllByAnnouncement).toHaveBeenCalledWith('a');
  });

  it('updates attribute', async () => {
    await controller.update('1', { name: 'x' } as any);
    expect(service.update).toHaveBeenCalledWith('1', { name: 'x' });
  });

  it('removes attribute', async () => {
    await controller.remove('1');
    expect(service.remove).toHaveBeenCalledWith('1');
  });
});
