import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';

export class SendMessageRequest {
    @ApiProperty({
        description: 'ID of the conversation',
        example: 'conv_123',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    conversationId: string;

    @ApiProperty({
        description: 'Message content',
        example: 'Hello, is this item still available?',
        maxLength: 1000,
        required: true
    })
    @IsString()
    @IsNotEmpty()
    @MaxLength(1000)
    message: string;

    @ApiProperty({
        description: 'Optional negotiation ID when the message belongs to a specific negotiation',
        example: 'nego_456',
        required: false
    })
    @IsOptional()
    @IsString()
    negotiationId?: string;
}
