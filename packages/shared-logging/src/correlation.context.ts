import { AsyncLocalStorage } from 'async_hooks';
import { v4 as uuidv4 } from 'uuid';

interface CorrelationStore {
    correlationId: string;
    method?: string;
    path?: string;
    ip?: string;
    userAgent?: string;
}

const storage = new AsyncLocalStorage<CorrelationStore>();

export const CorrelationContext = {
    run<T>(store: Partial<CorrelationStore> & { correlationId: string }, fn: () => T): T {
        return storage.run(store as CorrelationStore, fn);
    },

    get(): CorrelationStore | undefined {
        return storage.getStore();
    },

    getCorrelationId(): string {
        return storage.getStore()?.correlationId ?? uuidv4();
    },
};
