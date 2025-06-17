export interface LogContext {
    correlationId: string;
    userId?: string;
    service: string;
    method?: string;
    path?: string;
    ip?: string;
    userAgent?: string;
}

export interface LogMetadata {
    context?: LogContext;
    duration?: number;
    statusCode?: number;
    error?: Error;
    [key: string]: any;
}

export enum LogLevel {
    ERROR = 'error',
    WARN = 'warn',
    INFO = 'info',
    DEBUG = 'debug'
}

export interface LoggerConfig {
    level: LogLevel;
    service: string;
    enableConsole: boolean;
    enableFile: boolean;
    filePath?: string;
    enableElk?: boolean;
    elkConfig?: {
        host: string;
        port: number;
        index: string;
    };
}