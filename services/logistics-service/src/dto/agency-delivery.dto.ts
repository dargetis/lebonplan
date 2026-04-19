import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ReassignAgencyTransporterDto {
  @ApiProperty({
    description: 'ID du nouveau transporteur appartenant à la même agence',
    example: '0f2d3a1c-8d09-41a6-90b6-31a56d8f72a1',
  })
  @IsString()
  @IsNotEmpty()
  newTransporterId: string;
}
