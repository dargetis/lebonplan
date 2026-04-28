import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, ne } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import {
  AgencyAttachmentRequest,
  agencyAttachmentRequests,
  NewAgencyAttachmentRequest,
} from '../database/schema';
import { DrizzleAsyncProvider } from '../database/drizzle.provider';

type AgencyAttachmentRequestActorType = 'TRANSPORTER' | 'RELAY_POINT';
type AgencyAttachmentRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

@Injectable()
export class AgencyAttachmentRequestRepository {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async create(data: NewAgencyAttachmentRequest): Promise<AgencyAttachmentRequest> {
    const [created] = await this.db.insert(agencyAttachmentRequests).values(data).returning();
    return created;
  }

  async findById(id: string): Promise<AgencyAttachmentRequest | null> {
    const [request] = await this.db
      .select()
      .from(agencyAttachmentRequests)
      .where(eq(agencyAttachmentRequests.id, id))
      .limit(1);
    return request ?? null;
  }

  async findPendingByActor(
    actorType: AgencyAttachmentRequestActorType,
    actorId: string,
  ): Promise<AgencyAttachmentRequest | null> {
    const [request] = await this.db
      .select()
      .from(agencyAttachmentRequests)
      .where(
        and(
          eq(agencyAttachmentRequests.actorType, actorType),
          eq(agencyAttachmentRequests.actorId, actorId),
          eq(agencyAttachmentRequests.status, 'pending'),
        ),
      )
      .limit(1);
    return request ?? null;
  }

  async listForRequester(
    requesterUserId: string,
    filters?: {
      actorType?: AgencyAttachmentRequestActorType;
      actorId?: string;
      status?: AgencyAttachmentRequestStatus;
    },
  ): Promise<AgencyAttachmentRequest[]> {
    const conditions = [eq(agencyAttachmentRequests.requesterUserId, requesterUserId)];

    if (filters?.actorType) {
      conditions.push(eq(agencyAttachmentRequests.actorType, filters.actorType));
    }

    if (filters?.actorId) {
      conditions.push(eq(agencyAttachmentRequests.actorId, filters.actorId));
    }

    if (filters?.status) {
      conditions.push(eq(agencyAttachmentRequests.status, filters.status));
    }

    return this.db
      .select()
      .from(agencyAttachmentRequests)
      .where(and(...conditions))
      .orderBy(desc(agencyAttachmentRequests.createdAt));
  }

  async listForAgency(
    agencyId: string,
    filters?: {
      actorType?: AgencyAttachmentRequestActorType;
      status?: AgencyAttachmentRequestStatus;
    },
  ): Promise<AgencyAttachmentRequest[]> {
    const conditions = [eq(agencyAttachmentRequests.agencyId, agencyId)];

    if (filters?.actorType) {
      conditions.push(eq(agencyAttachmentRequests.actorType, filters.actorType));
    }

    if (filters?.status) {
      conditions.push(eq(agencyAttachmentRequests.status, filters.status));
    }

    return this.db
      .select()
      .from(agencyAttachmentRequests)
      .where(and(...conditions))
      .orderBy(desc(agencyAttachmentRequests.createdAt));
  }

  async updateStatus(
    id: string,
    status: AgencyAttachmentRequestStatus,
    options?: {
      reviewedByUserId?: string | null;
      rejectionReason?: string | null;
      reviewedAt?: Date | null;
    },
  ): Promise<AgencyAttachmentRequest | null> {
    const [updated] = await this.db
      .update(agencyAttachmentRequests)
      .set({
        status,
        reviewedByUserId: options?.reviewedByUserId ?? null,
        rejectionReason: options?.rejectionReason ?? null,
        reviewedAt: options?.reviewedAt ?? null,
        updatedAt: new Date(),
      })
      .where(eq(agencyAttachmentRequests.id, id))
      .returning();

    return updated ?? null;
  }

  async rejectOtherPendingForActor(
    actorType: AgencyAttachmentRequestActorType,
    actorId: string,
    exceptId: string,
    reviewedByUserId: string,
    rejectionReason: string,
  ): Promise<void> {
    await this.db
      .update(agencyAttachmentRequests)
      .set({
        status: 'rejected',
        reviewedByUserId,
        rejectionReason,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(agencyAttachmentRequests.actorType, actorType),
          eq(agencyAttachmentRequests.actorId, actorId),
          eq(agencyAttachmentRequests.status, 'pending'),
          ne(agencyAttachmentRequests.id, exceptId),
        ),
      );
  }
}
