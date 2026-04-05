import { Injectable, NestMiddleware } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { LoggerService } from './logger.service';
import { CorrelationContext } from './correlation.context';

export const CORRELATION_ID_HEADER = 'x-correlation-id';

@Injectable()
export class CorrelationMiddleware implements NestMiddleware {
    constructor(private readonly logger: LoggerService) { }

    use(req: any, res: any, next: () => void): void {
        const correlationId = (req.headers[CORRELATION_ID_HEADER] as string) || uuidv4();
        res.setHeader(CORRELATION_ID_HEADER, correlationId);
        req.correlationId = correlationId;
        req.logger = this.logger;

        CorrelationContext.run(
            {
                correlationId,
                method: req.method,
                path: req.path,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
            },
            () => {
                const startTime = Date.now();
                const originalSend = res.send.bind(res);
                res.send = (body: any) => {
                    this.logger.logResponse(res.statusCode, Date.now() - startTime);
                    return originalSend(body);
                };
                next();
            },
        );
    }
}
