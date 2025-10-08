import { ApiProperty } from '@nestjs/swagger';

export class ArchiveConversationRequest {
    @ApiProperty({
        description: 'Confirmation that user wants to archive the conversation',
        example: true,
        required: false,
        default: true
    })
    archive?: boolean = true;
}