import { IsString, IsNotEmpty, IsArray, ArrayMinSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CalculateRoutesDto {
  @ApiProperty({
    description: 'Array of announcement IDs',
    example: ['announce-123', 'announce-456'],
    type: [String]
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  @IsNotEmpty()
  announceIds: string[];

  @ApiProperty({
    description: 'Buyer address ID',
    example: 'address-uuid-123'
  })
  @IsString()
  @IsNotEmpty()
  buyerAddressId: string;

  @ApiProperty({
    description: 'Buyer selected relay point ID',
    example: 'rp-nsam-uuid'
  })
  @IsString()
  @IsNotEmpty()
  buyerSelectedRelayPointId: string;
}
