import { Injectable, Logger, MessageEvent } from '@nestjs/common';
import { Observable, Subject, merge, of } from 'rxjs';
import { filter, map } from 'rxjs/operators';

export interface RealtimeNotificationPayload {
  type:
    | 'connected'
    | 'notification.created'
    | 'message.sent'
    | 'negotiation.started'
    | 'coupon.created'
    | 'coupon.updated'
    | 'order.updated'
    | 'dispute.moderator.requested';
  userId: string;
  conversationId?: string;
  negotiationId?: string;
  messageId?: string;
  couponId?: string;
  orderId?: string;
  paymentId?: string;
  orderStatus?: string;
  disputeId?: string;
  escrowId?: string;
  notificationId?: number;
  notificationMessage?: string;
  emittedAt: string;
}

@Injectable()
export class RealtimeNotificationsService {
  private readonly logger = new Logger(RealtimeNotificationsService.name);
  private readonly events$ = new Subject<RealtimeNotificationPayload>();

  streamForUser(userId: string): Observable<MessageEvent> {
    this.logger.log(`Opening realtime SSE stream for user ${userId}`);

    return merge(
      of<RealtimeNotificationPayload>({
        type: 'connected',
        userId,
        emittedAt: new Date().toISOString(),
      }),
      this.events$.pipe(filter((event) => event.userId === userId)),
    ).pipe(map((payload) => ({ data: payload })));
  }

  publishToUsers(
    userIds: Array<string | number | undefined | null>,
    payload: Omit<RealtimeNotificationPayload, 'userId' | 'emittedAt'>,
  ): void {
    try {
      const emittedAt = new Date().toISOString();
      const uniqueUserIds = Array.from(
        new Set(
          userIds
            .filter((userId): userId is string | number => userId !== undefined && userId !== null)
            .map((userId) => String(userId))
            .filter(Boolean),
        ),
      );

      if (uniqueUserIds.length === 0) {
        this.logger.warn(
          `Skipping realtime event ${payload.type}: no valid target users`,
        );
        return;
      }

      this.logger.log(
        `Publishing realtime event ${payload.type} to users [${uniqueUserIds.join(', ')}]`,
      );

      uniqueUserIds.forEach((userId) => {
        const eventPayload = {
          ...payload,
          userId,
          emittedAt,
        };

        this.logger.debug(
          `Dispatching realtime event ${payload.type} to user ${userId}: ${JSON.stringify(eventPayload)}`,
        );

        this.events$.next(eventPayload);
      });

      this.logger.log(
        `Realtime event ${payload.type} dispatched successfully to ${uniqueUserIds.length} user(s)`,
      );
    } catch (error) {
      const err = error as Error;
      this.logger.error(
        `Failed to publish realtime event ${payload.type}`,
        err.stack,
      );
    }
  }
}
