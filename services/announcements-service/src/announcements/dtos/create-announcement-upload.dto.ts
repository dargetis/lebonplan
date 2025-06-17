import { ApiProperty } from '@nestjs/swagger';

export class CreateAnnouncementUploadDto {
  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    minItems: 1,
    maxItems: 5,
    description: '1 à 5 images (JPEG/PNG)',
  })
  images: any[];
}
