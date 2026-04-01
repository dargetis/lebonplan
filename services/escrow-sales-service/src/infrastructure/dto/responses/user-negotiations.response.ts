import { ApiProperty } from '@nestjs/swagger';

export class UserNegotiationResponse {
    @ApiProperty({
        description: 'Negotiation ID',
        example: 'nego_123'
    })
    negotiationId: string;

    @ApiProperty({
        description: 'Conversation ID associated with the negotiation',
        example: 'conv_456'
    })
    conversationId: string;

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
        example: 'ONGOING'
    })
    status: string;

    @ApiProperty({
        description: 'Whether negotiation is active',
        example: true
    })
    isActive: boolean;

    @ApiProperty({
        description: 'ID of the other participant',
        example: 'user_789'
    })
    otherParticipantId: string;

    @ApiProperty({
        description: 'User role in this negotiation',
        example: 'BUYER',
        enum: ['BUYER', 'SELLER']
    })
    role: 'BUYER' | 'SELLER';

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

export class NegotiationStatusResponse {
    @ApiProperty({
        description: 'Whether user has active negotiation for this announce',
        example: true
    })
    hasActiveNegotiation: boolean;

    @ApiProperty({
        description: 'Negotiation ID if exists',
        example: 'nego_123',
        required: false
    })
    negotiationId?: string;

    @ApiProperty({
        description: 'Current status if negotiation exists',
        example: 'ONGOING',
        required: false
    })
    status?: string;

    @ApiProperty({
        description: 'Proposed price in FCFA cents if negotiation exists',
        example: 12000000,
        required: false
    })
    proposedPrice?: number;

    @ApiProperty({
        description: 'Proposed price in FCFA if negotiation exists',
        example: 120000,
        required: false
    })
    proposedPriceInFCFA?: number;

    @ApiProperty({
        description: 'Negotiation creation date if exists',
        example: '2025-01-01T10:00:00.000Z',
        required: false
    })
    createdAt?: Date;

    @ApiProperty({
        description: 'Negotiation last update date if exists',
        example: '2025-01-01T10:30:00.000Z',
        required: false
    })
    updatedAt?: Date;
}
