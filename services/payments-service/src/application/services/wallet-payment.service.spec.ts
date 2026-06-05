import { WalletPaymentService } from './wallet-payment.service';

const createLogger = () =>
  ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  }) as any;

describe('WalletPaymentService', () => {
  let service: WalletPaymentService;
  let walletEventRepository: { getByOwner: jest.Mock; save: jest.Mock };
  let configHierarchy: { get: jest.Mock };
  let aggregate: { availableBalanceInCents: number; debit: jest.Mock; credit: jest.Mock };

  beforeEach(() => {
    aggregate = {
      availableBalanceInCents: 500000,
      debit: jest.fn(),
      credit: jest.fn(),
    };
    walletEventRepository = {
      getByOwner: jest.fn().mockResolvedValue(aggregate),
      save: jest.fn().mockResolvedValue(undefined),
    };
    configHierarchy = { get: jest.fn() };
    service = new WalletPaymentService(
      walletEventRepository as any,
      configHierarchy as any,
      createLogger(),
    );
  });

  describe('isWalletPaymentEnabled', () => {
    it('returns true when config resolves to boolean true', async () => {
      configHierarchy.get.mockResolvedValue(true);
      await expect(service.isWalletPaymentEnabled()).resolves.toBe(true);
    });

    it('returns true when config resolves to string "true"', async () => {
      configHierarchy.get.mockResolvedValue('true');
      await expect(service.isWalletPaymentEnabled()).resolves.toBe(true);
    });

    it('returns false when disabled', async () => {
      configHierarchy.get.mockResolvedValue(false);
      await expect(service.isWalletPaymentEnabled()).resolves.toBe(false);
    });
  });

  describe('holdForOrder', () => {
    it('debits the buyer wallet and persists', async () => {
      await service.holdForOrder({ buyerId: 'u1', orderId: 'o1', amountInCents: 100000 });

      expect(aggregate.debit).toHaveBeenCalledWith(
        expect.objectContaining({
          reference: 'o1',
          amountInCents: 100000,
          type: 'order_payment',
          referenceType: 'order',
          referenceId: 'o1',
        }),
      );
      expect(walletEventRepository.save).toHaveBeenCalledWith(aggregate);
    });

    it('propagates the insufficient-balance error from the aggregate', async () => {
      aggregate.debit.mockImplementation(() => {
        throw new Error('Insufficient available balance');
      });

      await expect(
        service.holdForOrder({ buyerId: 'u1', orderId: 'o1', amountInCents: 100000 }),
      ).rejects.toThrow('Insufficient available balance');
    });
  });

  describe('releaseForOrder', () => {
    it('credits a compensation back to the buyer wallet', async () => {
      await service.releaseForOrder({ buyerId: 'u1', orderId: 'o1', amountInCents: 100000 });

      expect(aggregate.credit).toHaveBeenCalledWith(
        expect.objectContaining({
          reference: 'o1',
          amountInCents: 100000,
          type: 'order_payment_reversal',
          balanceAvailability: 'AVAILABLE',
        }),
      );
      expect(walletEventRepository.save).toHaveBeenCalled();
    });

    it('is a no-op for non-positive amounts', async () => {
      await service.releaseForOrder({ buyerId: 'u1', orderId: 'o1', amountInCents: 0 });
      expect(walletEventRepository.getByOwner).not.toHaveBeenCalled();
      expect(aggregate.credit).not.toHaveBeenCalled();
    });
  });

  describe('releaseFromPayment', () => {
    it('releases the wallet amount stored in payment metadata', async () => {
      await service.releaseFromPayment(
        { userId: 'u1', orderId: 'o1', metadata: { walletAmountAppliedInCents: 100000 } },
        'payment_webhook_failed',
      );

      expect(aggregate.credit).toHaveBeenCalledWith(
        expect.objectContaining({ amountInCents: 100000, type: 'order_payment_reversal' }),
      );
    });

    it('does nothing when no wallet amount was applied', async () => {
      await service.releaseFromPayment(
        { userId: 'u1', orderId: 'o1', metadata: {} },
        'payment_webhook_failed',
      );
      expect(aggregate.credit).not.toHaveBeenCalled();
    });

    it('does nothing when userId is missing', async () => {
      await service.releaseFromPayment(
        { userId: null, orderId: 'o1', metadata: { walletAmountAppliedInCents: 100000 } },
        'payment_timeout',
      );
      expect(aggregate.credit).not.toHaveBeenCalled();
    });
  });
});
