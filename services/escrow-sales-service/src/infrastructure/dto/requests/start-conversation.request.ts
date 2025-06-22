import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class StartConversationRequest {
    @ApiProperty({
        description: 'ID of the seller to start conversation with',
        example: 'user_789',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    sellerId: string;

    @ApiProperty({
        description: 'Optional initial message to send',
        example: 'Hello, I am interested in your product',
        required: false,
        maxLength: 1000
    })
    @IsString()
    @IsOptional()
    @MaxLength(1000)
    initialMessage?: string;
}