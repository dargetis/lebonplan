import { Exclude, Expose } from 'class-transformer';

export class UserDto {
    @Expose()
    id: number;

    @Expose()
    email: string;

    @Expose()
    phone: string;

    @Expose()
    profilePicture: string;

    @Expose()
    createdAt: Date;

    @Expose()
    updatedAt: Date;

    @Expose()
    roles: any[];

    // Le champ passwordHash est exclu
    @Exclude()
    passwordHash: string;
}
