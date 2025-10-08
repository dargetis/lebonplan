import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function IsFileArray(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFileArray',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          return (
            Array.isArray(value) &&
            value.every((file) => file?.originalname && file?.buffer)
          );
        },
        defaultMessage(args: ValidationArguments) {
          return `Le champ ${args.property} doit être un tableau de fichiers valides.`;
        },
      },
    });
  };
}
