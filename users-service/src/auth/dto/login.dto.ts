import { IsEmail, IsNotEmpty } from 'class-validator';

export class LoginDto {
    @IsEmail({}, { message: 'Email non valide' })
    email: string;

    @IsNotEmpty({ message: 'Mot de passe requis' })
    password: string;
}
