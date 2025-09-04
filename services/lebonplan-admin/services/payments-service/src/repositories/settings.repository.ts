import { Injectable, Inject } from '@nestjs/common';
import { eq, and, desc } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import { settings, type Setting, type NewSetting } from '../database/schema/settings.schema';
import * as schema from '../database/schema';

@Injectable()
export class SettingsRepositoryService {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>
  ) {}

  async create(data: NewSetting): Promise<Setting> {
    const [result] = await this.db
      .insert(settings)
      .values(data)
      .returning();
    return result;
  }

  async findByKey(key: string): Promise<Setting | null> {
    const [result] = await this.db
      .select()
      .from(settings)
      .where(and(eq(settings.key, key), eq(settings.isActive, true)))
      .orderBy(desc(settings.priority))
      .limit(1);
    return result || null;
  }

  async findByCategory(category: string): Promise<Setting[]> {
    return await this.db
      .select()
      .from(settings)
      .where(and(eq(settings.category, category), eq(settings.isActive, true)))
      .orderBy(desc(settings.priority));
  }

  async findAll(): Promise<Setting[]> {
    return await this.db
      .select()
      .from(settings)
      .where(eq(settings.isActive, true))
      .orderBy(desc(settings.priority));
  }

  async updateByKey(key: string, value: string): Promise<Setting | null> {
    const [updated] = await this.db
      .update(settings)
      .set({ 
        value, 
        updatedAt: new Date() 
      })
      .where(eq(settings.key, key))
      .returning();
    return updated || null;
  }

  async deactivateByKey(key: string): Promise<Setting | null> {
    const [updated] = await this.db
      .update(settings)
      .set({ 
        isActive: false, 
        updatedAt: new Date() 
      })
      .where(eq(settings.key, key))
      .returning();
    return updated || null;
  }

  async upsert(key: string, value: string, category: string = 'general', description?: string, priority: number = 0): Promise<Setting> {
    const existing = await this.findByKey(key);
    
    if (existing) {
      const updated = await this.updateByKey(key, value);
      if (!updated) {
        throw new Error(`Failed to update setting: ${key}`);
      }
      return updated;
    }

    return await this.create({
      key,
      value,
      category,
      description,
      priority,
      isActive: true,
    });
  }

  async deleteAll(): Promise<void> {
    await this.db.delete(settings);
  }
}