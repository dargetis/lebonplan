import { Injectable } from '@nestjs/common';
import * as winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { LogContext, LogMetadata, LogLevel, LoggerConfig } from './types';
import { CorrelationContext } from './correlation.context';

@Injectable()
export class LoggerService {
    private logger: winston.Logger;
    private readonly serviceName: string;

    constructor(config: LoggerConfig) {
        this.serviceName = config.service;
        this.logger = this.createLogger(config);
    }

    private createLogger(config: LoggerConfig): winston.Logger {
        const formats = [
            winston.format.timestamp(),
            winston.format.errors({ stack: true }),
            winston.format.json()
        ];

        const transports: winston.transport[] = [];

        // Console transport
        if (config.enableConsole) {
            transports.push(
                new winston.transports.Console({
                    format: winston.format.combine(
                        winston.format.timestamp({ format: 'HH:mm:ss' }),
                        winston.format.errors({ stack: true }),
                        winston.format.colorize({ all: true }),
                        winston.format.printf(({ timestamp, level, message, correlationId, ...meta }) => {
                            const cid = correlationId ? ` [${correlationId}]` : '';
                            const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
                            return `${timestamp} ${level}${cid}: ${typeof message === 'object' ? JSON.stringify(message) : message}${extra}`;
                        })
                    ),
                    level: config.level
                })
            );
        }

        // File transport avec rotation journalière
        if (config.enableFile && config.filePath) {
            const dir = config.filePath.substring(0, config.filePath.lastIndexOf('/') + 1) || './logs/';
            const basename = config.filePath.substring(config.filePath.lastIndexOf('/') + 1).replace('.log', '');
            const rotation = config.rotation ?? {};

            transports.push(
                new DailyRotateFile({
                    dirname: dir,
                    filename: `${basename}-%DATE%.log`,
                    datePattern: rotation.datePattern ?? 'YYYY-MM-DD',
                    maxSize: rotation.maxSize ?? '50m',
                    maxFiles: rotation.maxFiles ?? '30d',
                    zippedArchive: rotation.compress ?? true,
                    format: winston.format.combine(...formats),
                    level: config.level,
                    auditFile: `${dir}.${basename}-audit.json`,
                })
            );
        }

        return winston.createLogger({
            level: config.level,
            format: winston.format.combine(...formats),
            transports,
            defaultMeta: {
                service: config.service
            }
        });
    }

    // no-op : le contexte est géré par AsyncLocalStorage via CorrelationContext
    setContext(_context: Partial<LogContext>): void {}
    setCorrelationId(_correlationId: string): void {}

    getCorrelationId(): string {
        return CorrelationContext.getCorrelationId();
    }

    private formatMessage(message: string, metadata?: LogMetadata): object {
        const ctx = CorrelationContext.get();
        return {
            message,
            correlationId: ctx?.correlationId,
            context: {
                correlationId: ctx?.correlationId,
                service: this.serviceName,
                method: ctx?.method,
                path: ctx?.path,
                ip: ctx?.ip,
                userAgent: ctx?.userAgent,
            },
            timestamp: new Date().toISOString(),
            ...metadata
        };
    }

    error(message: string, error?: Error, metadata?: LogMetadata): void {
        this.logger.error(this.formatMessage(message, { ...metadata, error }));
    }

    warn(message: string, metadata?: LogMetadata): void {
        this.logger.warn(this.formatMessage(message, metadata));
    }

    info(message: string, metadata?: LogMetadata): void {
        this.logger.info(this.formatMessage(message, metadata));
    }

    debug(message: string, metadata?: LogMetadata): void {
        this.logger.debug(this.formatMessage(message, metadata));
    }

    // Méthodes pour logging des requêtes HTTP
    logRequest(method: string, path: string, ip: string, userAgent: string): void {
        this.info(`HTTP Request: ${method} ${path}`);
    }

    logResponse(statusCode: number, duration: number): void {
        this.info(`HTTP Response: ${statusCode}`, { statusCode, duration });
    }

    // Méthodes pour logging des use cases
    logUseCaseStart(useCaseName: string, input?: any): void {
        this.info(`Use Case Started: ${useCaseName}`, {
            useCaseName,
            input: input ? JSON.stringify(input) : undefined,
        });
    }

    logUseCaseEnd(useCaseName: string, success: boolean, duration: number, output?: any): void {
        const level = success ? 'info' : 'error';
        const message = `Use Case ${success ? 'Completed' : 'Failed'}: ${useCaseName}`;
        this.logger[level](this.formatMessage(message, {
            useCaseName,
            success,
            duration,
            output: output ? JSON.stringify(output) : undefined,
        }));
    }

    // Logging des événements Kafka
    logKafkaEvent(eventType: string, topic: string, payload?: any): void {
        this.info(`Kafka Event: ${eventType}`, {
            eventType,
            topic,
            payload: payload ? JSON.stringify(payload) : undefined,
        });
    }
}
