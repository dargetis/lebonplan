import { Injectable, Inject } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, and, desc, count, sql, inArray, lt } from 'drizzle-orm';
import { LoggerService } from '@lebonplan/shared-logging';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { payments, Payment, NewPayment } from '../database/schema/payments.schema';

@Injectable()
export class PaymentRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
    private readonly logger: LoggerService
  ) { }

  async create(paymentData: NewPayment): Promise<Payment> {
    try {
      const [payment] = await this.db
        .insert(payments)
        .values({
          ...paymentData,
          updatedAt: new Date()
        })
        .returning();

      this.logger.debug('Payment record created successfully', {
        paymentId: payment.id,
        orderId: payment.orderId,
        userId: payment.userId,
        amount: payment.amount,
        paymentMethod: payment.paymentMethod,
        attemptCount: payment.attemptCount,
      });

      return payment;
    } catch (error) {
      this.logger.error('Failed to create payment record',
        error instanceof Error ? error : new Error(String(error)),
        { paymentData: { ...paymentData, userId: '[REDACTED]' } }
      );
      throw error;
    }
  }

  async findById(id: string): Promise<Payment | null> {
    try {
      const [payment] = await this.db
        .select()
        .from(payments)
        .where(eq(payments.id, id))
        .limit(1);

      this.logger.debug('Payment lookup by ID', {
        paymentId: id,
        found: !!payment
      });

      return payment || null;
    } catch (error) {
      this.logger.error('Failed to find payment by ID',
        error instanceof Error ? error : new Error(String(error)),
        { paymentId: id }
      );
      throw error;
    }
  }

  async findByReference(reference: string): Promise<Payment | null> {
    try {
      const [payment] = await this.db
        .select()
        .from(payments)
        .where(eq(payments.reference, reference))
        .limit(1);

      this.logger.debug('Payment lookup by reference', {
        reference,
        found: !!payment
      });

      return payment || null;
    } catch (error) {
      this.logger.error('Failed to find payment by reference',
        error instanceof Error ? error : new Error(String(error)),
        { reference }
      );
      throw error;
    }
  }

  async findByOrderId(orderId: string): Promise<Payment | null> {
    try {
      const [payment] = await this.db
        .select()
        .from(payments)
        .where(eq(payments.orderId, orderId))
        .limit(1);

      this.logger.debug('Payment lookup by order ID', {
        orderId,
        found: !!payment
      });

      return payment || null;
    } catch (error) {
      this.logger.error('Failed to find payment by order ID',
        error instanceof Error ? error : new Error(String(error)),
        { orderId }
      );
      throw error;
    }
  }

  async findByExternalPaymentId(externalPaymentId: string): Promise<Payment | null> {
    try {
      const [payment] = await this.db
        .select()
        .from(payments)
        .where(eq(payments.externalPaymentId, externalPaymentId))
        .limit(1);

      this.logger.debug('Payment lookup by external ID', {
        externalPaymentId,
        found: !!payment
      });

      return payment || null;
    } catch (error) {
      this.logger.error('Failed to find payment by external ID',
        error instanceof Error ? error : new Error(String(error)),
        { externalPaymentId }
      );
      throw error;
    }
  }

  async updateStatus(id: string, status: Payment['status'], externalPaymentId?: string): Promise<Payment> {
    try {
      const updateData: Partial<Payment> = {
        status,
        updatedAt: new Date()
      };

      if (externalPaymentId) {
        updateData.externalPaymentId = externalPaymentId;
      }

      const [payment] = await this.db
        .update(payments)
        .set(updateData)
        .where(eq(payments.id, id))
        .returning();

      this.logger.info('Payment status updated', {
        paymentId: id,
        oldStatus: 'unknown', // Would need to fetch first to know old status
        newStatus: status,
        externalPaymentId
      });

      return payment;
    } catch (error) {
      this.logger.error('Failed to update payment status',
        error instanceof Error ? error : new Error(String(error)),
        { paymentId: id, status, externalPaymentId }
      );
      throw error;
    }
  }

  async update(id: string, updateData: Partial<Payment>): Promise<Payment> {
    try {
      const [payment] = await this.db
        .update(payments)
        .set({
          ...updateData,
          updatedAt: new Date()
        })
        .where(eq(payments.id, id))
        .returning();

      this.logger.info('Payment updated', {
        paymentId: id,
        updatedFields: Object.keys(updateData)
      });

      return payment;
    } catch (error) {
      this.logger.error('Failed to update payment',
        error instanceof Error ? error : new Error(String(error)),
        { paymentId: id, updateData }
      );
      throw error;
    }
  }

  async findByUserAndStatus(userId: string, status: Payment['status']): Promise<Payment[]> {
    try {
      const userPayments = await this.db
        .select()
        .from(payments)
        .where(and(
          eq(payments.userId, userId),
          eq(payments.status, status)
        ));

      this.logger.debug('User payments lookup by status', {
        userId: '[REDACTED]',
        status,
        count: userPayments.length
      });

      return userPayments;
    } catch (error) {
      this.logger.error('Failed to find user payments by status',
        error instanceof Error ? error : new Error(String(error)),
        { userId: '[REDACTED]', status }
      );
      throw error;
    }
  }

  async findAll(limit?: number, offset?: number, status?: Payment['status']): Promise<Payment[]> {
    try {
      const baseQuery = this.db
        .select()
        .from(payments);

      const queryWithStatus = status
        ? baseQuery.where(eq(payments.status, status))
        : baseQuery;

      const queryWithOrder = queryWithStatus.orderBy(desc(payments.createdAt));

      const queryWithOffset = offset !== undefined
        ? queryWithOrder.offset(offset)
        : queryWithOrder;

      const finalQuery = limit !== undefined
        ? queryWithOffset.limit(limit)
        : queryWithOffset;

      const allPayments = await finalQuery;

      this.logger.debug('All payments lookup', {
        limit,
        offset,
        status,
        count: allPayments.length
      });

      return allPayments;
    } catch (error) {
      this.logger.error('Failed to find all payments',
        error instanceof Error ? error : new Error(String(error)),
        { limit, offset, status }
      );
      throw error;
    }
  }

  async count(status?: Payment['status']): Promise<number> {
    try {
      const baseQuery = this.db
        .select({ count: sql<number>`count(*)` })
        .from(payments);

      const finalQuery = status
        ? baseQuery.where(eq(payments.status, status))
        : baseQuery;

      const result = await finalQuery;
      return Number(result[0]?.count || 0);
    } catch (error) {
      this.logger.error('Failed to count payments',
        error instanceof Error ? error : new Error(String(error)),
        { status }
      );
      throw error;
    }
  }

  /**
   * Find payments still awaiting provider confirmation after the configured timeout.
   * These rows are candidates for automatic cancellation by the scheduler.
   */
  async findTimedOutPaymentsBefore(cutoff: Date): Promise<Payment[]> {
    try {
      const rows = await this.db
        .select()
        .from(payments)
        .where(
          and(
            inArray(payments.status, ['pending', 'processing']),
            lt(payments.createdAt, cutoff),
          ),
        )
        .orderBy(payments.createdAt);

      this.logger.debug('Timed out payments lookup', {
        cutoff: cutoff.toISOString(),
        count: rows.length,
      });

      return rows;
    } catch (error) {
      this.logger.error(
        'Failed to find timed out payments',
        error instanceof Error ? error : new Error(String(error)),
        { cutoff: cutoff.toISOString() },
      );
      throw error;
    }
  }
}
