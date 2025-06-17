import { Injectable, NestMiddleware } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { LoggerService } from './logger.service';

export const CORRELATION_ID_HEADER = 'x-correlation-id';

@Injectable()
export class CorrelationMiddleware implements NestMiddleware {
    constructor(private readonly logger: LoggerService) { }

    use(req: any, res: any, next: () => void): void {
        const startTime = Date.now();

        // Générer ou récupérer le correlation ID
        let correlationId = req.headers[CORRELATION_ID_HEADER] as string;
        if (!correlationId) {
            correlationId = uuidv4();
        }

        // Ajouter dans les headers de réponse
        res.setHeader(CORRELATION_ID_HEADER, correlationId);

        // IMPORTANT: Configurer le logger GLOBAL avec le contexte
        this.logger.setCorrelationId(correlationId);
        this.logger.setContext({
            correlationId,
            method: req.method,
            path: req.path,
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            service: process.env.SERVICE_NAME || 'unknown'
        });

        // Intercepter la fin de la réponse
        const originalSend = res.send;
        const loggerRef = this.logger;

        res.send = function (body: any) {
            const duration = Date.now() - startTime;

            // Logger la réponse avec le même correlation ID
            loggerRef.logResponse(res.statusCode, duration);

            return originalSend.call(this, body);
        };

        // Attacher le logger à la requête ET le correlation ID
        req.logger = this.logger;
        req.correlationId = correlationId;

        next();
    }
}

// Decorator pour extraire le logger de la requête
export const GetLogger = () => {
    return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
        const originalMethod = descriptor.value;

        descriptor.value = function (...args: any[]) {
            const req = args.find(arg => arg && arg.logger);
            if (req && req.logger) {
                // Attacher le logger à l'instance du controller
                (this as any).logger = req.logger;
            }
            return originalMethod.apply(this, args);
        };

        return descriptor;
    };
};