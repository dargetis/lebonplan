import { Module, DynamicModule, Global } from '@nestjs/common';
import { LoggerService } from './logger.service';
import { CorrelationMiddleware } from './correlation.middleware';
import { LoggerConfig, LogLevel } from './types';

@Global()
@Module({})
export class LoggingModule {
    static forRoot(config?: Partial<LoggerConfig>): DynamicModule {
        const defaultConfig: LoggerConfig = {
            level: process.env.LOG_LEVEL as LogLevel || LogLevel.INFO,
            service: process.env.SERVICE_NAME || 'lebonplan-service',
            enableConsole: process.env.NODE_ENV !== 'production',
            enableFile: process.env.NODE_ENV === 'production',
            filePath: process.env.LOG_FILE_PATH || './logs/app.log',
            enableElk: process.env.ENABLE_ELK === 'true',
            elkConfig: process.env.ELK_HOST ? {
                host: process.env.ELK_HOST,
                port: parseInt(process.env.ELK_PORT || '9200'),
                index: process.env.ELK_INDEX || 'lebonplan-logs'
            } : undefined
        };

        const finalConfig = { ...defaultConfig, ...config };

        const loggerProvider = {
            provide: LoggerService,
            useFactory: () => new LoggerService(finalConfig),
        };

        return {
            module: LoggingModule,
            providers: [
                loggerProvider,
                CorrelationMiddleware
            ],
            exports: [LoggerService, CorrelationMiddleware],
        };
    }
}