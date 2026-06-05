import { StartPaymentRequestUseCase } from './start-payment-request.usecase';

const createLogger = () =>
  ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    logUseCaseStart: jest.fn(),
    logUseCaseEnd: jest.fn(),
    getCorrelationId: jest.fn().mockReturnValue('corr-1'),
  }) as any;

describe('StartPaymentRequestUseCase (wallet amount)', () => {
  let useCase: StartPaymentRequestUseCase;
  let orderRepository: { findById: jest.Mock; update: jest.Mock };
  let paymentService: { createPaymentRequest: jest.Mock };
  let kafkaProducer: { sendPaymentInitiated: jest.Mock };

  const buildOrder = (overrides: Record<string, unknown> = {}) => {
    const order: any = {
      id: 'o1',
      buyerId: 'u1',
      buyerEmail: 'b@example.com',
      buyerPhone: '690000000',
      totalAmount: 500000,
      totalAmountInFCFA: 5000,
      totalItems: 2,
      uniqueSellers: ['s1'],
      items: [{}, {}],
      totalAmountBySeller: new Map([['s1', 500000]]),
      isPending: true,
      status: 'PENDING',
      ...overrides,
    };
    order.requestPayment = jest.fn().mockReturnValue({ ...order, status: 'PAYMENT_REQUESTED' });
    return order;
  };

  const paymentSuccess = (data: Record<string, unknown> = {}) => ({
    ok: true,
    trace: [],
    data: {
      paymentRequestId: 'pr1',
      paymentUrl: undefined,
      provider: 'wallet',
      instructions: 'ok',
      expiresAt: new Date(),
      walletOnly: false,
      walletAmountAppliedInCents: 0,
      remainingAmountInCents: 0,
      ...data,
    },
  });

  beforeEach(() => {
    orderRepository = {
      findById: jest.fn(),
      update: jest.fn().mockResolvedValue(undefined),
    };
    paymentService = { createPaymentRequest: jest.fn() };
    kafkaProducer = { sendPaymentInitiated: jest.fn().mockResolvedValue(undefined) };
    useCase = new StartPaymentRequestUseCase(
      orderRepository as any,
      paymentService as any,
      createLogger(),
      kafkaProducer as any,
    );
  });

  it('clamps the requested wallet amount to the order total', async () => {
    orderRepository.findById.mockResolvedValue(buildOrder({ totalAmount: 500000 }));
    paymentService.createPaymentRequest.mockResolvedValue(
      paymentSuccess({ walletOnly: true, walletAmountAppliedInCents: 500000 }),
    );

    await useCase.execute({
      orderId: 'o1',
      buyerId: 'u1',
      walletAmountToApplyInCents: 999999,
    } as any);

    expect(paymentService.createPaymentRequest).toHaveBeenCalledWith(
      expect.objectContaining({ walletAmountToApplyInCents: 500000 }),
    );
  });

  it('floors a negative wallet amount to zero', async () => {
    orderRepository.findById.mockResolvedValue(buildOrder());
    paymentService.createPaymentRequest.mockResolvedValue(paymentSuccess());

    await useCase.execute({
      orderId: 'o1',
      buyerId: 'u1',
      walletAmountToApplyInCents: -100,
    } as any);

    expect(paymentService.createPaymentRequest).toHaveBeenCalledWith(
      expect.objectContaining({ walletAmountToApplyInCents: 0 }),
    );
  });

  it('passes a partial wallet amount through unchanged (split payment)', async () => {
    orderRepository.findById.mockResolvedValue(buildOrder({ totalAmount: 500000 }));
    paymentService.createPaymentRequest.mockResolvedValue(
      paymentSuccess({
        walletOnly: false,
        walletAmountAppliedInCents: 100000,
        remainingAmountInCents: 400000,
      }),
    );

    const result = await useCase.execute({
      orderId: 'o1',
      buyerId: 'u1',
      walletAmountToApplyInCents: 100000,
    } as any);

    expect(paymentService.createPaymentRequest).toHaveBeenCalledWith(
      expect.objectContaining({ walletAmountToApplyInCents: 100000 }),
    );
    expect(result.isSuccess).toBe(true);
    expect(result.value.data).toEqual(
      expect.objectContaining({
        walletOnly: false,
        walletAmountAppliedInCents: 100000,
        remainingAmountInCents: 400000,
      }),
    );
  });

  it('defaults to zero wallet amount when none is provided', async () => {
    orderRepository.findById.mockResolvedValue(buildOrder());
    paymentService.createPaymentRequest.mockResolvedValue(paymentSuccess());

    await useCase.execute({ orderId: 'o1', buyerId: 'u1' } as any);

    expect(paymentService.createPaymentRequest).toHaveBeenCalledWith(
      expect.objectContaining({ walletAmountToApplyInCents: 0 }),
    );
  });
});
