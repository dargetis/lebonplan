import { CorrelationContext } from './correlation.context';
import { v4 as uuidv4 } from 'uuid';

export function WithCorrelation(): MethodDecorator {
    return (_target, _propertyKey, descriptor: PropertyDescriptor) => {
        const original = descriptor.value;
        descriptor.value = async function (...args: any[]) {
            return CorrelationContext.run(
                { correlationId: uuidv4() },
                () => original.apply(this, args),
            );
        };
        return descriptor;
    };
}
