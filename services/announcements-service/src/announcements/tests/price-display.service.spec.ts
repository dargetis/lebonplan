import { Test, TestingModule } from '@nestjs/testing';
import { PriceDisplayService } from '../price-display.service';
import { CommissionService } from '../commission.service';

describe('PriceDisplayService', () => {
  let service: PriceDisplayService;
  let commissionService: CommissionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PriceDisplayService,
        {
          provide: CommissionService,
          useValue: {
            getCommissionDetails: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PriceDisplayService>(PriceDisplayService);
    commissionService = module.get<CommissionService>(CommissionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateDisplayPrice', () => {
    it('should calculate price without commission correctly', () => {
      // Mock commission service
      jest.spyOn(commissionService, 'getCommissionDetails').mockReturnValue({
        amount: 100000,
        categoryId: 'test-category',
        tier: { min: 50001, max: 100000, percentage: 4.8 },
        commission: 4800,
        commissionPercentage: 4.8,
      });

      const result = service.calculateDisplayPrice(
        100000, // prix original
        0, // remise
        'without_commission', // mode d'affichage
        'test-category'
      );

      expect(result).toEqual({
        displayPrice: 100000, // Prix affiché = prix après remise (sans commission)
        sellerReceives: 100000, // Vendeur reçoit le prix après remise
        commission: 4800, // Commission calculée
        commissionPercentage: 4.8, // Pourcentage de commission
        originalPrice: 100000, // Prix original
        discount: 0, // Remise
        priceDisplayMode: 'without_commission', // Mode d'affichage
      });
    });

    it('should calculate price with commission correctly', () => {
      // Mock commission service
      jest.spyOn(commissionService, 'getCommissionDetails').mockReturnValue({
        amount: 100000,
        categoryId: 'test-category',
        tier: { min: 50001, max: 100000, percentage: 4.8 },
        commission: 4800,
        commissionPercentage: 4.8,
      });

      const result = service.calculateDisplayPrice(
        100000, // prix original
        0, // remise
        'with_commission', // mode d'affichage
        'test-category'
      );

      expect(result).toEqual({
        displayPrice: 104800, // Prix affiché = prix après remise + commission
        sellerReceives: 100000, // Vendeur reçoit le prix après remise
        commission: 4800, // Commission calculée
        commissionPercentage: 4.8, // Pourcentage de commission
        originalPrice: 100000, // Prix original
        discount: 0, // Remise
        priceDisplayMode: 'with_commission', // Mode d'affichage
      });
    });

    it('should handle discount correctly', () => {
      // Mock commission service
      jest.spyOn(commissionService, 'getCommissionDetails').mockReturnValue({
        amount: 90000, // Prix après remise de 10000
        categoryId: 'test-category',
        tier: { min: 50001, max: 100000, percentage: 4.8 },
        commission: 4320, // Commission sur 90000
        commissionPercentage: 4.8,
      });

      const result = service.calculateDisplayPrice(
        100000, // prix original
        10000, // remise
        'with_commission', // mode d'affichage
        'test-category'
      );

      expect(result).toEqual({
        displayPrice: 94320, // Prix affiché = 90000 + 4320
        sellerReceives: 90000, // Vendeur reçoit 90000
        commission: 4320, // Commission sur 90000
        commissionPercentage: 4.8,
        originalPrice: 100000,
        discount: 10000,
        priceDisplayMode: 'with_commission',
      });
    });
  });

  describe('calculateDisplayPricesForAnnouncements', () => {
    it('should calculate prices for multiple announcements efficiently', () => {
      // Mock commission service
      jest.spyOn(commissionService, 'getCommissionDetails').mockImplementation((amount) => ({
        amount,
        categoryId: 'test-category',
        tier: { min: 50001, max: 100000, percentage: 4.8 },
        commission: amount * 0.048,
        commissionPercentage: 4.8,
      }));

      const announcements = [
        {
          id: '1',
          price: 100000,
          discount: 0,
          priceDisplayMode: 'without_commission',
          categoryId: 'test-category',
        },
        {
          id: '2',
          price: 100000,
          discount: 0,
          priceDisplayMode: 'with_commission',
          categoryId: 'test-category',
        },
        {
          id: '3',
          price: 50000,
          discount: 5000,
          priceDisplayMode: 'with_commission',
          categoryId: 'test-category',
        },
      ];

      const results = service.calculateDisplayPricesForAnnouncements(announcements);

      expect(results).toHaveLength(3);
      
      // Vérifier que chaque annonce a un priceDisplay
      results.forEach((result, index) => {
        expect(result).toHaveProperty('priceDisplay');
        expect(result.priceDisplay).toHaveProperty('displayPrice');
        expect(result.priceDisplay).toHaveProperty('sellerReceives');
        expect(result.priceDisplay).toHaveProperty('commission');
        expect(result.priceDisplay).toHaveProperty('priceDisplayMode');
      });

      // Vérifier les calculs spécifiques
      expect(results[0].priceDisplay.displayPrice).toBe(100000); // without_commission
      expect(results[1].priceDisplay.displayPrice).toBe(104800); // with_commission
      expect(results[2].priceDisplay.displayPrice).toBe(47160); // 45000 + 2160 (commission sur 45000)
    });
  });
});
