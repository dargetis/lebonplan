import { ApiProperty } from '@nestjs/swagger';

export class SendMessageResponse {
    @ApiProperty({
        description: 'Message ID',
        example: 'msg_123'
    })
    messageId: string;

    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_456',
        required: false
    })
    negotiationId?: string;

    @ApiProperty({
        description: 'Sender ID',
        example: 'user_789'
    })
    senderId: string;

    @ApiProperty({
        description: 'Message content',
        example: 'Hello, is this item still available?'
    })
    message: string;

    @ApiProperty({
        description: 'Message type',
        example: 'USER'
    })
    type: string;

    @ApiProperty({
        description: 'Message creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;
}

export class MessageCouponSummary {
    @ApiProperty({
        description: 'Coupon ID',
        example: 'coupon_123'
    })
    couponId: string;

    @ApiProperty({
        description: 'Coupon version',
        example: 2
    })
    couponVersion: number;

    @ApiProperty({
        description: 'Whether this message coupon is actionable (latest version)',
        example: true
    })
    isActionable: boolean;
}

export class ConversationMessageResponse {
    @ApiProperty({
        description: 'Message ID',
        example: 'msg_123'
    })
    messageId: string;

    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_456'
    })
    conversationId: string;

    @ApiProperty({
        description: 'Sender ID',
        example: 'user_789'
    })
    senderId: string;

    @ApiProperty({
        description: 'Message content',
        example: 'Hello, is this item still available?'
    })
    message: string;

    @ApiProperty({
        description: 'Message type',
        example: 'USER'
    })
    type: string;

    @ApiProperty({
        description: 'Whether this is a system message',
        example: false
    })
    isSystemMessage: boolean;

    @ApiProperty({
        description: 'Associated negotiation ID if message is linked to a specific negotiation',
        example: 'nego_456',
        required: false
    })
    negotiationId?: string;

    @ApiProperty({
        description: 'Message coupon information if message contains a coupon',
        type: MessageCouponSummary,
        required: false
    })
    messageCoupon?: MessageCouponSummary;

    @ApiProperty({
        description: 'Message creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;
}

export class MessageResponse {
    @ApiProperty({
        description: 'Message ID',
        example: 'msg_123'
    })
    messageId: string;

    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_456'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Sender ID',
        example: 'user_789'
    })
    senderId: string;

    @ApiProperty({
        description: 'Message content',
        example: 'Hello, is this item still available?'
    })
    message: string;

    @ApiProperty({
        description: 'Message type',
        example: 'USER'
    })
    type: string;

    @ApiProperty({
        description: 'Whether this is a system message',
        example: false
    })
    isSystemMessage: boolean;

    @ApiProperty({
        description: 'Message creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;
}

export class PaginationResponse {
    @ApiProperty({
        description: 'Whether there are more messages',
        example: true
    })
    hasMore: boolean;

    @ApiProperty({
        description: 'Cursor for next page (optional)',
        example: 'msg_456',
        required: false
    })
    nextCursor?: string;

    @ApiProperty({
        description: 'Total count of messages',
        example: 25
    })
    totalCount: number;

    @ApiProperty({
        description: 'Page limit used',
        example: 20
    })
    limit: number;
}

export class GetMessagesResponse {
    @ApiProperty({
        description: 'Array of messages',
        type: [MessageResponse]
    })
    messages: MessageResponse[];

    @ApiProperty({
        description: 'Pagination metadata',
        type: PaginationResponse
    })
    pagination: PaginationResponse;
}

export class GetConversationMessagesResponse {
    @ApiProperty({
        description: 'Array of conversation messages',
        type: [ConversationMessageResponse]
    })
    messages: ConversationMessageResponse[];

    @ApiProperty({
        description: 'Pagination metadata',
        type: PaginationResponse
    })
    pagination: PaginationResponse;
}