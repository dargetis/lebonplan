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
    rotation?: {
        maxSize?: string;   // ex: '20m', '1g'
        maxFiles?: string;  // ex: '14d' (14 jours), '30' (30 fichiers)
        datePattern?: string; // ex: 'YYYY-MM-DD'
        compress?: boolean;   // gzip les anciens fichiers
    };
    enableElk?: boolean;
    elkConfig?: {
        host: string;
        port: number;
        index: string;
    };
}