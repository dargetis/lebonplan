import { ApiProperty } from '@nestjs/swagger';

export class ApiErrorResponse {
    @ApiProperty({
        description: 'HTTP status code',
        example: 400
    })
    statusCode: number;

    @ApiProperty({
        description: 'Error message',
        example: 'Announce not found'
    })
    message: string;

    @ApiProperty({
        description: 'Error details',
        example: 'ANNOUNCE_NOT_FOUND'
    })
    error: string;

    @ApiProperty({
        description: 'Request timestamp',
        example: '2025-01-01T10:00:00.000Z'
    })
    timestamp: string;

    @ApiProperty({
        description: 'Request path',
        example: '/v1/carts/add'
    })
    path: string;
}

export class ApiSuccessResponse {
    @ApiProperty({
        description: 'Success message',
        example: 'Operation completed successfully'
    })
    message: string;

    @ApiProperty({
        description: 'Response timestamp',
        example: '2025-01-01T10:00:00.000Z'
    })
    timestamp: string;
}