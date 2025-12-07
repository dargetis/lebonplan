import { IsArray, IsString, ArrayMinSize, ArrayMaxSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { validationMessages } from '../../common/validation-messages';

export class GetMultipleAnnouncementsDto {
  @ApiProperty({
    description: 'Liste des IDs des annonces à récupérer',
    type: [String],
    example: ['60d0fe4f5311236168a109ca', '60d0fe4f5311236168a109cb'],
    minItems: 1,
    maxItems: 100,
  })
  @IsArray({ message: validationMessages.isArray('IDs') })
  @ArrayMinSize(1, { message: 'Au moins un ID est requis' })
  @ArrayMaxSize(100, { message: 'Maximum 100 IDs autorisés' })
  @IsString({ each: true, message: validationMessages.isString('ID') })
  ids: string[];
}
