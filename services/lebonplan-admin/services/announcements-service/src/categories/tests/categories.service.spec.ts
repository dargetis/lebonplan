import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from '../categories.service';
import { PrismaClient } from '../generated/prisma';
import { createMock } from '@golevelup/ts-jest';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: PrismaClient;

  // Constantes de tests
  const validCategoryId = '60d5ec4f8f1d2c6f8f1d2c6f';
  const invalidCategoryId = 'invalid-id';
  const fixedDate = new Date('2025-03-14T12:00:00Z');

  // Catégorie parent (utilisée par getOne et dans create pour vérifier l'existence du parent)
  const mockParentCategory = {
    id: 'parentId-1',
    name: 'Parent Category',
    parentId: null,
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  // Catégorie avec un parent défini
  const mockCategory = {
    id: validCategoryId,
    name: 'Electronics',
    parentId: mockParentCategory.id,
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaClient, useValue: createMock<PrismaClient>() },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
    prisma = module.get(PrismaClient);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Tests de la méthode create
  describe('create', () => {
    it('should create a category successfully', async () => {
      const dto = { name: 'Electronics' };
      // Ici, on simule la création d'une catégorie sans parent (parentId: null)
      const createdCategory = { ...mockCategory, parentId: null };
      jest.spyOn(prisma.category, 'create').mockResolvedValue(createdCategory);
      await expect(service.create(dto)).resolves.toEqual(createdCategory);
    });

    it('should throw an error if parentId is invalid', async () => {
      const dto = { name: 'Laptops', parentId: 'invalid-object-id' };
      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if parent category does not exist', async () => {
      const dto = { name: 'Laptops', parentId: validCategoryId };
      // On simule l'absence de la catégorie parente
      jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(null);
      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });
  });

  // Tests de la méthode getOne
  describe('getOne', () => {
    it('should return a category with its parents', async () => {
      jest
        .spyOn(prisma.category, 'findUnique')
        .mockResolvedValueOnce(mockCategory)
        .mockResolvedValueOnce(mockParentCategory);
      await expect(service.getOne(validCategoryId)).resolves.toEqual({
        category: mockCategory,
        parents: [mockParentCategory],
      });
    });

    it('should throw NotFoundException if category does not exist', async () => {
      jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(null);
      await expect(service.getOne(validCategoryId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if category id is invalid', async () => {
      await expect(service.getOne(invalidCategoryId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // Tests de la méthode update
  describe('update', () => {
    const updatedData = { name: 'Updated Title' };
    const updatedCategory = { ...mockCategory, ...updatedData };

    it('should update a category successfully', async () => {
      jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(mockCategory);
      jest.spyOn(prisma.category, 'update').mockResolvedValue(updatedCategory);
      await expect(
        service.update(validCategoryId, updatedData),
      ).resolves.toEqual(updatedCategory);
    });

    it('should throw BadRequestException if category id is invalid', async () => {
      await expect(
        service.update(invalidCategoryId, updatedData),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if category does not exist', async () => {
      jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(null);
      await expect(
        service.update(validCategoryId, updatedData),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // Tests de la méthode remove
  describe('remove', () => {
    it('should delete a category successfully', async () => {
      jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(mockCategory);
      jest.spyOn(prisma.category, 'delete').mockResolvedValue(mockCategory);
      await expect(service.remove(mockCategory.id)).resolves.toEqual(true);
    });

    it('should throw BadRequestException if category id is invalid', async () => {
      await expect(service.remove(invalidCategoryId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException if category does not exist', async () => {
      jest.spyOn(prisma.category, 'findUnique').mockResolvedValue(null);
      await expect(service.remove(validCategoryId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // Tests de la méthode list
  describe('list', () => {
    it('should return an empty array when no categories exist', async () => {
      jest.spyOn(prisma.category, 'findMany').mockResolvedValueOnce([]);
      const result = await service.list();
      expect(result).toEqual([]);
    });

    it('should return a single root category when only root categories exist', async () => {
      const categories = [
        {
          id: 'a',
          name: 'Root Category',
          parentId: null,
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
      ];
      jest.spyOn(prisma.category, 'findMany').mockResolvedValueOnce(categories);
      const result = await service.list();
      expect(result).toEqual([{ ...categories[0], children: [] }]);
    });

    it('should return a tree with nested children', async () => {
      // "a" est racine ; "b" et "c" sont enfants de "a" ; "d" est enfant de "b"
      const categories = [
        {
          id: 'a',
          name: 'Root Category',
          parentId: null,
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
        {
          id: 'b',
          name: 'Child Category 1',
          parentId: 'a',
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
        {
          id: 'c',
          name: 'Child Category 2',
          parentId: 'a',
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
        {
          id: 'd',
          name: 'Grandchild Category',
          parentId: 'b',
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
      ];
      jest.spyOn(prisma.category, 'findMany').mockResolvedValueOnce(categories);
      const result = await service.list();
      const expectedTree = [
        {
          id: 'a',
          name: 'Root Category',
          parentId: null,
          createdAt: fixedDate,
          updatedAt: fixedDate,
          children: [
            {
              id: 'b',
              name: 'Child Category 1',
              parentId: 'a',
              createdAt: fixedDate,
              updatedAt: fixedDate,
              children: [
                {
                  id: 'd',
                  name: 'Grandchild Category',
                  parentId: 'b',
                  createdAt: fixedDate,
                  updatedAt: fixedDate,
                  children: [],
                },
              ],
            },
            {
              id: 'c',
              name: 'Child Category 2',
              parentId: 'a',
              createdAt: fixedDate,
              updatedAt: fixedDate,
              children: [],
            },
          ],
        },
      ];
      expect(result).toEqual(expectedTree);
    });

    it('should ignore orphan categories with non-existent parents', async () => {
      const categories = [
        {
          id: 'a',
          name: 'Root Category',
          parentId: null,
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
        {
          id: 'b',
          name: 'Orphan Category',
          parentId: 'nonexistent',
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
      ];
      jest.spyOn(prisma.category, 'findMany').mockResolvedValueOnce(categories);
      const result = await service.list();
      expect(result).toEqual([{ ...categories[0], children: [] }]);
    });
  });

  // Tests de la méthode getSubcategories
  describe('getSubcategories', () => {
    it('should return subcategories for a given parentId', async () => {
      const parentId = validCategoryId;
      const mockSubcategories = [
        {
          id: 'subcat1',
          name: 'Subcategory 1',
          parentId,
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
        {
          id: 'subcat2',
          name: 'Subcategory 2',
          parentId,
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
      ];
      jest
        .spyOn(prisma.category, 'findMany')
        .mockResolvedValueOnce(mockSubcategories);
      const result = await service.getSubcategories(parentId);
      expect(result).toEqual(mockSubcategories);
    });

    it('should return an empty array when no subcategories exist', async () => {
      const parentId = validCategoryId;
      jest.spyOn(prisma.category, 'findMany').mockResolvedValueOnce([]);
      const result = await service.getSubcategories(parentId);
      expect(result).toEqual([]);
    });

    it('should propagate errors when prisma.category.findMany fails', async () => {
      const parentId = validCategoryId;
      const error = new Error('Database error');
      jest.spyOn(prisma.category, 'findMany').mockRejectedValueOnce(error);
      await expect(service.getSubcategories(parentId)).rejects.toThrow(error);
    });
  });
});
