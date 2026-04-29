import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';
import * as schema from '../database/schema';
import { kycDocuments, type KycDocument, type NewKycDocument } from '../database/schema';

@Injectable()
export class KycDocumentRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async create(data: NewKycDocument): Promise<KycDocument> {
    const [created] = await this.db.insert(kycDocuments).values(data).returning();
    return created;
  }

  async findById(id: string): Promise<KycDocument | null> {
    const [document] = await this.db
      .select()
      .from(kycDocuments)
      .where(eq(kycDocuments.id, id))
      .limit(1);
    return document || null;
  }

  async findByActor(
    actorType: 'TRANSPORTER' | 'RELAY_POINT' | 'AGENCY',
    actorId: string,
  ): Promise<KycDocument[]> {
    return await this.db
      .select()
      .from(kycDocuments)
      .where(and(
        eq(kycDocuments.actorType, actorType),
        eq(kycDocuments.actorId, actorId),
      ))
      .orderBy(desc(kycDocuments.createdAt));
  }

  async findByActorAndTypes(
    actorType: 'TRANSPORTER' | 'RELAY_POINT' | 'AGENCY',
    actorId: string,
    documentTypes: Array<
      'IDENTITY_FRONT' | 'IDENTITY_BACK' | 'SELFIE' | 'DRIVING_LICENSE' | 'VEHICLE_PHOTO' | 'SHOP_FRONT_PHOTO' | 'SHOP_INTERIOR_PHOTO' | 'SIGNED_CONTRACT'
    >,
  ): Promise<KycDocument[]> {
    return await this.db
      .select()
      .from(kycDocuments)
      .where(and(
        eq(kycDocuments.actorType, actorType),
        eq(kycDocuments.actorId, actorId),
        inArray(kycDocuments.documentType, documentTypes),
      ))
      .orderBy(desc(kycDocuments.createdAt));
  }

  async update(id: string, data: Partial<NewKycDocument>): Promise<KycDocument | null> {
    const [updated] = await this.db
      .update(kycDocuments)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(kycDocuments.id, id))
      .returning();
    return updated || null;
  }
}
