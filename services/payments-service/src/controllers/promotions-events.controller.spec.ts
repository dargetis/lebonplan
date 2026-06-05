import { PromotionsEventsController } from './promotions-events.controller';

const createLogger = () =>
  ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  }) as any;

describe('PromotionsEventsController', () => {
  let controller: PromotionsEventsController;
  let walletEventRepository: { getByOwner: jest.Mock; save: jest.Mock };
  let configHierarchy: { get: jest.Mock };
  let aggregate: { credit: jest.Mock };

  const configValues = (overrides: Record<string, unknown> = {}) => {
    const base: Record<string, unknown> = {
      promo_first_purchase_enabled: true,
      promo_first_purchase_amount: 100000,
      promo_first_purchase_min_order: 0,
      promo_first_purchase_expiry_days: 0,
      ...overrides,
    };
    configHierarchy.get.mockImplementation((key: string, fallback: unknown) =>
      Promise.resolve(key in base ? base[key] : fallback),
    );
  };

  const event = (overrides: Record<string, unknown> = {}) => ({
    orderId: 'o1',
    buyerId: 'u1',
    totalAmountInCents: 500000,
    isFirstCompleted: true,
    completedAt: '2026-06-05T10:00:00.000Z',
    ...overrides,
  });

  beforeEach(() => {
    aggregate = { credit: jest.fn() };
    walletEventRepository = {
      getByOwner: jest.fn().mockResolvedValue(aggregate),
      save: jest.fn().mockResolvedValue(undefined),
    };
    configHierarchy = { get: jest.fn() };
    controller = new PromotionsEventsController(
      walletEventRepository as any,
      configHierarchy as any,
      createLogger(),
    );
  });

  it('grants the first-purchase bonus when enabled and conditions are met', async () => {
    configValues();
    await controller.handleOrderCompleted(event() as any);

    expect(aggregate.credit).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: 'first_purchase',
        amountInCents: 100000,
        type: 'promo_first_purchase',
        referenceType: 'promo',
        referenceId: 'first_purchase',
        balanceAvailability: 'AVAILABLE',
      }),
    );
    expect(walletEventRepository.save).toHaveBeenCalledWith(aggregate);
  });

  it('does not grant when the promotion is disabled', async () => {
    configValues({ promo_first_purchase_enabled: false });
    await controller.handleOrderCompleted(event() as any);
    expect(aggregate.credit).not.toHaveBeenCalled();
  });

  it('does not grant when the order is not the first completed one', async () => {
    configValues();
    await controller.handleOrderCompleted(event({ isFirstCompleted: false }) as any);
    expect(walletEventRepository.getByOwner).not.toHaveBeenCalled();
    expect(aggregate.credit).not.toHaveBeenCalled();
  });

  it('does not grant when the order total is below the configured minimum', async () => {
    configValues({ promo_first_purchase_min_order: 600000 });
    await controller.handleOrderCompleted(event({ totalAmountInCents: 500000 }) as any);
    expect(aggregate.credit).not.toHaveBeenCalled();
  });

  it('sets an expiry date when expiry days are configured', async () => {
    configValues({ promo_first_purchase_expiry_days: 30 });
    await controller.handleOrderCompleted(event() as any);

    const creditArg = aggregate.credit.mock.calls[0][0];
    expect(creditArg.metadata.expiresAt).toEqual(expect.any(String));
  });

  it('ignores invalid events without a buyer id', async () => {
    configValues();
    await controller.handleOrderCompleted({ orderId: 'o1', totalAmountInCents: 500000 } as any);
    expect(aggregate.credit).not.toHaveBeenCalled();
  });
});
