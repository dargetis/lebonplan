import { ApiProperty } from '@nestjs/swagger';
import { ApiErrorResponse } from './common.response';

export class StartNegotiationResponse {
    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_123'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_456'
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
        description: 'Announce ID',
        example: 'announce_123'
    })
    announceId: string;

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
        description: 'Negotiation status',
        example: 'PENDING'
    })
    status: string;

    @ApiProperty({
        description: 'System message ID for negotiation start',
        example: 'msg_789'
    })
    systemMessageId: string;

    @ApiProperty({
        description: 'Success message',
        example: 'Negotiation started successfully'
    })
    message: string;
}

export class NegotiationResponse {
    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_123'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Conversation ID',
        example: 'conv_456'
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
        description: 'Announce ID',
        example: 'announce_123'
    })
    announceId: string;

    @ApiProperty({
        description: 'Announce title',
        example: 'iPhone 13 Pro Max 256GB'
    })
    announceTitle: string;

    @ApiProperty({
        description: 'Original announce price in FCFA cents',
        example: 15000000
    })
    announceOriginalPrice: number;

    @ApiProperty({
        description: 'Original announce price in FCFA',
        example: 150000
    })
    announceOriginalPriceInFCFA: number;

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
        description: 'Negotiation status',
        example: 'PENDING'
    })
    status: string;

    @ApiProperty({
        description: 'Whether negotiation is active',
        example: true
    })
    isActive: boolean;

    @ApiProperty({
        description: 'Negotiation creation date',
        example: '2025-01-01T10:00:00.000Z'
    })
    createdAt: Date;

    @ApiProperty({
        description: 'Negotiation last update date',
        example: '2025-01-01T10:30:00.000Z'
    })
    updatedAt: Date;
}