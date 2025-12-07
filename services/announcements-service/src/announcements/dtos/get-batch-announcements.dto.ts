import { IsArray, IsMongoId, ArrayMinSize, ArrayMaxSize } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';
import { Transform } from 'class-transformer';

export class GetBatchAnnouncementsDto {
  @IsArray({ message: validationMessages.isArray('IDs') })
  @ArrayMinSize(1, { message: 'Au moins un ID est requis' })
  @ArrayMaxSize(100, { message: 'Maximum 100 IDs autorisés' })
  @Transform(({ value }) => {
    // Support pour query string ?ids=id1,id2,id3 ou body { ids: [...] }
    if (typeof value === 'string') {
      return value.split(',').map((id: string) => id.trim()).filter(Boolean);
    }
    return Array.isArray(value) ? value : [value];
  })
  @IsMongoId({ each: true, message: validationMessages.isMongoId('ID') })
  ids: string[];
}
