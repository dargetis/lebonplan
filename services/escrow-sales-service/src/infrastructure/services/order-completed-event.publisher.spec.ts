import { KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { OrderCompletedEventPublisher } from './order-completed-event.publisher';

const createCompletedOrder = (overrides: Record<string, unknown> = {}) => ({
  id: 'order-1',
  buyerId: 'buyer-1',
  totalAmount: 500000,
  updatedAt: new Date('2026-06-07T12:00:00.000Z'),
  isCompleted: true,
  ...overrides,
});

describe('OrderCompletedEventPublisher', () => {
  let publisher: OrderCompletedEventPublisher;
  let orderRepository: { countByBuyerIdAndStatus: jest.Mock };
  let kafkaProducer: { emit: jest.Mock };
  let logger: { info: jest.Mock; error: jest.Mock };

  beforeEach(() => {
    orderRepository = {
      countByBuyerIdAndStatus: jest.fn().mockResolvedValue(1),
    };
    kafkaProducer = { emit: jest.fn().mockResolvedValue(undefined) };
    logger = { info: jest.fn(), error: jest.fn() };
    publisher = new OrderCompletedEventPublisher(
      orderRepository as any,
      kafkaProducer as any,
      logger as any,
    );
  });

  it('publishes escrow.order.completed with isFirstCompleted=true for the first order', async () => {
    await publisher.publish(createCompletedOrder() as any);

    expect(kafkaProducer.emit).toHaveBeenCalledWith(KAFKA_EVENTS['escrow-sales-service'].ORDER_COMPLETED, {
      orderId: 'order-1',
      buyerId: 'buyer-1',
      totalAmountInCents: 500000,
      isFirstCompleted: true,
      completedAt: '2026-06-07T12:00:00.000Z',
    });
  });

  it('sets isFirstCompleted=false when the buyer already has completed orders', async () => {
    orderRepository.countByBuyerIdAndStatus.mockResolvedValue(2);

    await publisher.publish(createCompletedOrder() as any);

    expect(kafkaProducer.emit).toHaveBeenCalledWith(
      KAFKA_EVENTS['escrow-sales-service'].ORDER_COMPLETED,
      expect.objectContaining({ isFirstCompleted: false }),
    );
  });

  it('does not publish when the order is not completed', async () => {
    await publisher.publish(createCompletedOrder({ isCompleted: false }) as any);

    expect(kafkaProducer.emit).not.toHaveBeenCalled();
  });

  it('does not throw when kafka emit fails', async () => {
    kafkaProducer.emit.mockRejectedValue(new Error('kafka down'));

    await expect(publisher.publish(createCompletedOrder() as any)).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalled();
  });
});
