import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class AddUpdateRequest {
    @ApiProperty({ description: 'Texte (rich text) de la mise à jour' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(10000)
    richText!: string;
}
