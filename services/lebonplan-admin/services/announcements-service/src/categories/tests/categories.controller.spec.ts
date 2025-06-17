import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from '../categories.controller';
import { CategoriesService } from '../categories.service';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let service: CategoriesService;

  // Données de test
  const mockCategory = {
    id: '60d5ec4f8f1d2c6f8f1d2c6f',
    name: 'Electronics',
    parentId: null,
    createdAt: new Date('2025-03-14T12:00:00Z'),
    updatedAt: new Date('2025-03-14T12:00:00Z'),
  };

  const createCategoryDto = { name: 'Electronics' };
  const updateCategoryDto = { name: 'Updated Electronics' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: {
            create: jest.fn().mockResolvedValue(mockCategory),
            list: jest.fn().mockResolvedValue([mockCategory]),
            getOne: jest
              .fn()
              .mockResolvedValue({ category: mockCategory, parents: [] }),
            update: jest
              .fn()
              .mockResolvedValue({ ...mockCategory, ...updateCategoryDto }),
            remove: jest.fn().mockResolvedValue(true),
            getSubcategories: jest.fn().mockResolvedValue([mockCategory]),
          },
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
    service = module.get<CategoriesService>(CategoriesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call service.create and return the created category', async () => {
      const result = await controller.create(createCategoryDto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.create).toHaveBeenCalledWith(createCategoryDto);
      expect(result).toEqual(mockCategory);
    });
  });

  describe('list', () => {
    it('should return a list of categories', async () => {
      const result = await controller.list();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.list).toHaveBeenCalled();
      expect(result).toEqual([mockCategory]);
    });
  });

  describe('get', () => {
    it('should return a category with its parents', async () => {
      const id = mockCategory.id;
      const expected = { category: mockCategory, parents: [] };
      const result = await controller.get(id);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.getOne).toHaveBeenCalledWith(id);
      expect(result).toEqual(expected);
    });
  });

  describe('update', () => {
    it('should update a category and return the updated category', async () => {
      const id = mockCategory.id;
      const expected = { ...mockCategory, ...updateCategoryDto };
      const result = await controller.update(id, updateCategoryDto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.update).toHaveBeenCalledWith(id, updateCategoryDto);
      expect(result).toEqual(expected);
    });
  });

  describe('remove', () => {
    it('should remove a category and return true', async () => {
      const id = mockCategory.id;
      const result = await controller.remove(id);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.remove).toHaveBeenCalledWith(id);
      expect(result).toEqual(true);
    });
  });

  describe('getSubcategories', () => {
    it('should return subcategories for a given parentId', async () => {
      const parentId = 'some-parent-id';
      const subcategories = [mockCategory];
      // On simule ici un appel spécifique pour getSubcategories
      (service.getSubcategories as jest.Mock).mockResolvedValueOnce(
        subcategories,
      );
      const result = await controller.getSubcategories(parentId);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(service.getSubcategories).toHaveBeenCalledWith(parentId);
      expect(result).toEqual(subcategories);
    });
  });
});
