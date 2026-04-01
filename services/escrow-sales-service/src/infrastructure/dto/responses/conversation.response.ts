import { ApiProperty } from '@nestjs/swagger';
import { ConversationMessageResponse } from './message.response';

export class StartConversationResponse {
    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_123'
    })
    conversationId: string;

    @ApiProperty({
        description: 'Buyer ID',
        example: 'user_456'
    })
    buyerId: string;

    @ApiProperty({
        description: 'Seller ID',
        example: 'user_789'
    })
    sellerId: string;

    @ApiProperty({
        description: 'Whether this is an existing conversation',
        example: false
    })
    isExisting: boolean;

    @ApiProperty({
        description: 'Initial message ID if message was sent',
        example: 'msg_123',
        required: false
    })
    initialMessageId?: string;

    @ApiProperty({
        description: 'Success message',
        example: 'Conversation started successfully'
    })
    message: string;
}

export class ConversationSummary {
    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_123'
    })
    conversationId: string;

    @ApiProperty({
        description: 'Buyer ID',
        example: 'user_456'
    })
    buyerId: string;

    @ApiProperty({
        description: 'Seller ID',
        example: 'user_789'
    })
    sellerId: string;

    @ApiProperty({
        description: 'Other participant ID for the requesting user',
        example: 'user_789'
    })
    otherParticipantId: string;

    @ApiProperty({
        description: 'Whether conversation is archived by the requesting user',
        example: false
    })
    isArchivedByUser: boolean;

    @ApiProperty({
        description: 'Whether conversation is archived by both users',
        example: false
    })
    isArchivedByBoth: boolean;

    @ApiProperty({
        description: 'Last message preview',
        example: 'Hello, I am interested in your product',
        required: false
    })
    lastMessage?: string;

    @ApiProperty({
        description: 'Last message timestamp',
        example: '2025-01-01T10:30:00.000Z',
        required: false
    })
    lastMessageAt?: Date;

    @ApiProperty({
        description: 'Number of unread messages for the requesting user',
        example: 3
    })
    unreadCount: number;

    @ApiProperty({
        description: 'Number of active negotiations in this conversation',
        example: 2
    })
    activeNegotiationsCount: number;

    @ApiProperty({
        description: 'Conversation creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;

    @ApiProperty({
        description: 'Conversation last update date',
        example: '2025-01-01T10:30:00.000Z'
    })
    updatedAt: Date;
}

export class NegotiationSummary {
    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_123'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Announce ID',
        example: 'announce_456'
    })
    announceId: string;

    @ApiProperty({
        description: 'Announce title',
        example: 'iPhone 13 Pro Max 256GB'
    })
    announceTitle: string;

    @ApiProperty({
        description: 'Current negotiation status',
        example: 'PENDING'
    })
    status: string;

    @ApiProperty({
        description: 'Whether negotiation is active',
        example: true
    })
    isActive: boolean;

    @ApiProperty({
        description: 'Proposed price in FCFA cents',
        example: 12000000
    })
    proposedPrice: number;

    @ApiProperty({
        description: 'Proposed price in FCFA',
        example: 120000
    })
    proposedPriceInFCFA: number;

    @ApiProperty({
        description: 'Negotiation creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;
}

export class ConversationResponse {
    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_123'
    })
    conversationId: string;

    @ApiProperty({
        description: 'Buyer ID',
        example: 'user_456'
    })
    buyerId: string;

    @ApiProperty({
        description: 'Seller ID',
        example: 'user_789'
    })
    sellerId: string;

    @ApiProperty({
        description: 'Whether conversation is archived by the requesting user',
        example: false
    })
    isArchivedByUser: boolean;

    @ApiProperty({
        description: 'Whether conversation is archived by both users',
        example: false
    })
    isArchivedByBoth: boolean;

    @ApiProperty({
        description: 'Number of messages in the conversation',
        example: 15
    })
    messageCount: number;

    @ApiProperty({
        description: 'Number of negotiations in the conversation',
        example: 3
    })
    negotiationCount: number;

    @ApiProperty({
        description: 'Recent messages in the conversation',
        type: [ConversationMessageResponse],
        required: false
    })
    recentMessages?: ConversationMessageResponse[];
    
    @ApiProperty({
        description: 'Last message timestamp',
        example: '2025-01-01T10:30:00.000Z',
        required: false
    })
    lastMessageAt?: Date;
    
    @ApiProperty({
        description: 'Whether conversation is archived by the other user',
        example: false
    })
    isArchivedByOther: boolean;

    @ApiProperty({
        description: 'Negotiations in the conversation',
        type: [NegotiationSummary]
    })
    negotiations: NegotiationSummary[];

    @ApiProperty({
        description: 'Conversation creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;

    @ApiProperty({
        description: 'Conversation last update date',
        example: '2025-01-01T10:30:00.000Z'
    })
    updatedAt: Date;
}

export class UserConversationsResponse {
    @ApiProperty({
        description: 'List of conversations',
        type: [ConversationSummary]
    })
    conversations: ConversationSummary[];

    @ApiProperty({
        description: 'Total number of conversations',
        example: 42
    })
    totalCount: number;

    @ApiProperty({
        description: 'Number of conversations returned',
        example: 20
    })
    limit: number;

    @ApiProperty({
        description: 'Number of conversations skipped',
        example: 0
    })
    offset: number;

    @ApiProperty({
        description: 'Whether archived conversations are included',
        example: false
    })
    includeArchived: boolean;
}

export class ArchiveConversationResponse {
    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_123'
    })
    conversationId: string;

    @ApiProperty({
        description: 'Whether conversation is now archived by both users',
        example: false
    })
    isArchivedByBoth: boolean;

    @ApiProperty({
        description: 'Success message',
        example: 'Conversation archived successfully'
    })
    message: string;
}
