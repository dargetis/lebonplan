export interface DisputeFilters {
    status?: string;
    buyerId?: string;
    sellerId?: string;
    orderId?: string;
    page?: number;
    limit?: number;
}

export interface DisputeEvidence {
    url: string;
    uploadedBy: string;
    uploadedAt: string;
    label?: string;
}

export interface DisputeUpdate {
    actorId: string;
    role: string;
    richText: string;
    createdAt: string;
}

export interface Dispute {
    id: string;
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    status: string;
    description: string;
    evidences: DisputeEvidence[];
    updates: DisputeUpdate[];
    moderatorRequestedAt?: Date | null;
    resolvedAt?: Date | null;
    resolvedBy?: string | null;
    resolution?: string | null;
    resolutionNote?: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateDisputeData {
    id: string;
    escrowId: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    description: string;
}

export interface DisputeRepository {
    create(data: CreateDisputeData): Promise<Dispute>;
    findById(id: string): Promise<Dispute | null>;
    findByEscrowId(escrowId: string): Promise<Dispute | null>;
    findByBuyerId(buyerId: string): Promise<Dispute[]>;
    findBySellerId(sellerId: string): Promise<Dispute[]>;
    listWithFilters(filters: DisputeFilters): Promise<{ items: Dispute[]; total: number }>;
    update(id: string, data: Partial<Pick<Dispute, 'status' | 'moderatorRequestedAt' | 'resolvedAt' | 'resolvedBy' | 'resolution' | 'resolutionNote'>>): Promise<Dispute>;
    appendEvidence(id: string, evidence: DisputeEvidence): Promise<Dispute>;
    appendUpdate(id: string, update: DisputeUpdate): Promise<Dispute>;
}
