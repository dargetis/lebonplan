import { DynamicModule, Global, Inject, Injectable, Module, OnModuleInit } from '@nestjs/common';
import { createStorageRegistry, StorageRegistry } from './storage-registry';
import type { DiskConfig } from './types';

export const STORAGE = 'STORAGE';
const STORAGE_BOOTSTRAP_DISKS = 'STORAGE_BOOTSTRAP_DISKS';

type StorageModuleOptions = {
  disks: DiskConfig[];
};

@Global()
@Module({})
export class StorageModule {
  static forDisks(options: StorageModuleOptions): DynamicModule {
    return {
      module: StorageModule,
      providers: [
        {
          provide: STORAGE,
          useFactory: () => createStorageRegistry({ disks: options.disks }),
        },
        {
          provide: STORAGE_BOOTSTRAP_DISKS,
          useFactory: (storage: StorageRegistry) => storage.listDisks(),
          inject: [STORAGE],
        },
        StorageBootstrapService,
      ],
      exports: [STORAGE],
    };
  }
}

@Injectable()
class StorageBootstrapService implements OnModuleInit {
  constructor(
    @Inject(STORAGE_BOOTSTRAP_DISKS)
    private readonly disks: Array<{ ensureReady(): Promise<void> }>,
  ) {}

  async onModuleInit(): Promise<void> {
    const results = await Promise.allSettled(this.disks.map((disk) => disk.ensureReady()));
    for (const result of results) {
      if (result.status === 'rejected') {
        const message = result.reason instanceof Error ? result.reason.message : String(result.reason);
        console.warn(`[shared-storage] Disk bootstrap skipped: ${message}`);
      }
    }
  }
}
