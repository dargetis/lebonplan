import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CalculateRoutesDto {
  @ApiProperty({
    description: 'Announcement ID',
    example: 'announce-123'
  })
  @IsString()
  @IsNotEmpty()
  announceId: string;

  @ApiProperty({
    description: 'Buyer selected relay point ID',
    example: 'rp-nsam-uuid'
  })
  @IsString()
  @IsNotEmpty()
  buyerSelectedRelayPointId: string;
}
