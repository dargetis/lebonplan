import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject, merge, of } from 'rxjs';
import { filter, map } from 'rxjs/operators';

export interface MessageStreamPayload {
    type: 'connected' | 'message.sent' | 'coupon.created' | 'coupon.updated';
    userId: string;
    conversationId?: string;
    negotiationId?: string;
    messageId?: string;
    couponId?: string;
    timestamp: string;
}

@Injectable()
export class MessageStreamService {
    private readonly events$ = new Subject<MessageStreamPayload>();

    streamForUser(userId: string): Observable<MessageEvent> {
        return merge(
            of<MessageStreamPayload>({
                type: 'connected',
                userId,
                timestamp: new Date().toISOString()
            }),
            this.events$.pipe(filter((event) => event.userId === userId))
        ).pipe(
            map((payload) => ({ data: payload }))
        );
    }

    publishToUsers(
        userIds: string[],
        payload: Omit<MessageStreamPayload, 'userId' | 'timestamp'>
    ): void {
        const uniqueUserIds = Array.from(new Set(userIds.filter(Boolean)));

        uniqueUserIds.forEach((userId) => {
            this.events$.next({
                ...payload,
                userId,
                timestamp: new Date().toISOString()
            });
        });
    }
}
