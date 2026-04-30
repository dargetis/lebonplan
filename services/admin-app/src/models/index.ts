// ============================================
// MODELS CENTRALISÉS - SOURCE UNIQUE DE VÉRITÉ
// ⚠️ CES TYPES DOIVENT CORRESPONDRE EXACTEMENT AU BACKEND
// ============================================

// ============================================
// USERS & ROLES (users-service)
// ============================================

/**
 * Tous les rôles utilisateur (backend). Une seule source de vérité :
 * si le backend change une valeur, on met à jour uniquement ici.
 */
export enum UserRole {
    ADMIN = 'admin',
    USER = 'user',
    TRANSPORTER = 'transporter',
    RELAY_POINT_REPRESENTATIVE = 'relay_point_representative',
    AGENCY_OWNER = 'agency_owner',
}

/** Alias pour usage dans Role.roleName (égal à UserRole). */
export type RoleName = UserRole;

export interface Role {
    id: number;
    roleName: RoleName;
    description?: string;
}

/** Rôles qui peuvent devenir le contexte actif de session. */
export type AppSessionRoleName =
    | UserRole.ADMIN
    | UserRole.AGENCY_OWNER
    | UserRole.TRANSPORTER
    | UserRole.RELAY_POINT_REPRESENTATIVE;

export interface User {
    id: string;
    email: string;
    username?: string;
    phone?: string;
    profilePicture?: string;
    rate?: number;
    rateCount?: number;
    createdAt: string;
    roles: Role[];
    status: string;
}

export interface Notification {
    id: number;
    userId?: number;
    message: string;
    read: boolean;
    status?: string;
    createdAt: string;
    updatedAt?: string;
}

// ============================================
// AGENCIES (logistics-service/agencies.schema.ts)
// ============================================

export interface Agency {
    id: string;
    ownerId: string; // User ID from users-service
    name: string;
    description?: string;
    phoneNumber: string;
    email: string;
    address: string;
    city: string;
    isActive: boolean;
    kycStatus: KycStatus;
    licenseNumber: string;
    invitationCode: string | null;
    metadata?: Record<string, any>;
    createdAt: string;
    updatedAt: string;
}

export type AgencyAttachmentActorType = 'TRANSPORTER' | 'RELAY_POINT';
export type AgencyAttachmentRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface AgencyAttachmentRequest {
    id: string;
    agencyId: string;
    agencyName: string;
    actorType: AgencyAttachmentActorType;
    actorId: string;
    actorName: string;
    requesterUserId: string;
    submittedCode: string;
    status: AgencyAttachmentRequestStatus;
    rejectionReason?: string | null;
    reviewedByUserId?: string | null;
    reviewedAt?: Date | string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
}

// ============================================
// TRANSPORTERS (logistics-service/transporters.schema.ts)
// ============================================

export type TransporterType = 'TAXI' | 'MOTO' | 'VELO' | 'CARGO' | 'BUS' | 'CAMION';
export type TransporterStatus = 'ENCOURSE' | 'LIBRE';
export type KycStatus = 'pending' | 'approved' | 'rejected' | 'exempt';
export type KycDocumentType =
    | 'IDENTITY_FRONT'
    | 'IDENTITY_BACK'
    | 'SELFIE'
    | 'DRIVING_LICENSE'
    | 'VEHICLE_PHOTO'
    | 'SHOP_FRONT_PHOTO'
    | 'SHOP_INTERIOR_PHOTO'
    | 'SIGNED_CONTRACT';
export type KycDocumentReviewStatus = 'pending' | 'approved' | 'rejected';

export interface KycDocument {
    id: string;
    documentType: KycDocumentType;
    originalFilename: string;
    mimeType: string;
    status: KycDocumentReviewStatus;
    rejectionReason?: string | null;
    storageRef: string;
    createdAt: string;
    updatedAt: string;
}

export interface Transporter {
    id: string;
    representantId: string; // User ID from users-service
    name: string;
    type: TransporterType;
    capacityWeightGrams: number;
    capacityHeightCm: number;
    capacityWidthCm: number;
    zones: string[];
    phoneNumber: string;
    email?: string;
    licenseNumber?: string;
    vehicleInfo?: string;
    status: TransporterStatus;
    kycStatus: KycStatus;
    currentLocation?: string;
    isAvailable: boolean;
    createdAt: string;
    updatedAt: string;
}

// ============================================
// RELAY POINTS (logistics-service/relay-points.schema.ts)
// ============================================

export type RelayPointStatus = 'active' | 'maintenance' | 'full';

export interface RelayPoint {
    id: string;
    representantId: string; // User ID from users-service
    name: string;
    address: string;
    city: string;
    latitude: string; // decimal(10,8) → string en JS
    longitude: string; // decimal(11,8) → string en JS
    metadata?: Record<string, any>;
    capacityWeightGrams: number;
    capacityHeightCm: number;
    capacityWidthCm: number;
    contactPerson?: string;
    contactPhone: string;
    contactEmail?: string;
    status: RelayPointStatus;
    kycStatus: KycStatus;
    openingHours?: string;
    specialInstructions?: string;
    createdAt: string;
    updatedAt: string;
}

// ============================================
// PRICING REVISIONS (payments-service/pricing_versions)
// ============================================

export type {
    AgencyRoutePricingRules,
    AnnouncementPricingRules,
    InitializeDefaultPricingResponse,
    PaymentProviderPricingRules,
    PayoutProviderPricingRules,
    PricingDefaultTier,
    PricingFamily,
    PricingRevisionDetail,
    PricingRevisionPicker,
    PricingRevisionStatus,
    PricingRevisionSummary,
    PricingRulesByFamily,
    PricingScopeType,
    RelayPointPricingRules,
    TransporterPricingRules,
} from '@lebonplan/shared-pricing';

// ============================================
// ANNOUNCEMENTS (announcements-service - MongoDB/Prisma)
// ============================================

export interface EmbeddedSeller {
    id: number;
    username: string;
    email: string;
    rate: number;
    rateCount: number;
    profilePicture?: string;
}

export interface Attribute {
    id: string;
    name: string;
    value: string;
    createdAt: string;
    announcementId: string;
}

export type PromotionType = 'BOOST' | 'SPONSOR';
export type PromotionStatus = 'PENDING' | 'PAID' | 'ACTIVE' | 'CANCELED' | 'EXPIRED';

export interface Promotion {
    id: string;
    type: PromotionType;
    status: PromotionStatus;
    startDate: string;
    endDate: string;
    paymentId?: string;
    announcementId: string;
    createdAt: string;
    updatedAt: string;
}

export interface Announcement {
    id: string; // MongoDB ObjectId
    title: string;
    description: string;
    fullDescription?: string;
    price: number;
    discount: number;
    stockQuantity: number;
    condition: string; // 'new' | 'used' | 'vintage'
    conditionRate?: number;
    tags: string[];
    images: string[];
    rate: number;
    rateCount: number;
    viewCount: number;
    interactionCount: number;
    cartCount: number;
    city: string;
    district: string;
    categoryId: string;
    brand?: string;
    attributes?: Attribute[];
    promotions?: Promotion[];
    seller: EmbeddedSeller;
    weightGrams?: number;
    lengthCm?: number;
    thicknessCm?: number;
    freeDelivery: boolean;
    acceptHandDelivery: boolean;
    currency?: string;
    priceDisplayMode: string; // 'without_commission' | 'with_commission'
    depositAddressId: string; // ID de l'adresse de dépôt du vendeur (REQUIS)
    preferredRelayPointIds: string[]; // Points relais préférés (optionnel, tableau vide par défaut)
    createdAt: string;
    updatedAt: string;
}

export interface Category {
    id: string;
    name: string;
    description?: string;
    image?: string;
    parentId?: string;
    createdAt: string;
    updatedAt: string;
}

// ============================================
// ORDERS/COMMANDES (escrow-sales-service)
// Basé sur les DTOs EXACTS du backend (OrderSummaryResponse, GetOrderResponse)
// ============================================

export type OrderStatus =
    | 'PENDING'
    | 'PAYMENT_REQUESTED'
    | 'PAYMENT_CONFIRMED'
    | 'COMPLETED'
    | 'CANCELLED';

// OrderItemResponse - DTO exact du backend (GetOrderResponse.items)
export interface OrderItemResponse {
    itemId: string;
    announceId: string;
    sellerId: string;
    name: string;
    quantity: number;
    unitPrice: number; // En centimes FCFA
    unitPriceInFCFA: number;
    originalUnitPrice: number;
    originalUnitPriceInFCFA: number;
    totalPrice: number; // En centimes FCFA
    totalPriceInFCFA: number;
    discountAmount: number;
    discountPercentage: number;
    hasCoupon: boolean;
    couponId?: string;
}

// OrderSummaryResponse - DTO exact du backend (GET /orders - liste)
// Correspond EXACTEMENT à OrderSummaryResponse dans get-my-orders.usecase.ts
export interface OrderSummaryResponse {
    orderId: string;
    buyerId?: string; // Disponible dans admin controller (optionnel pour compatibilité)
    status: string;
    totalAmount: number; // En centimes FCFA
    totalAmountInFCFA: number;
    totalItems: number;
    uniqueSellers: string[];
    sellerItemsCount: Record<string, number>;
    createdAt: Date | string;
    updatedAt: Date | string;
}

// GetOrderResponse - DTO exact du backend (GET /orders/:id - détails)
// Correspond EXACTEMENT à GetOrderResponse dans get-order.usecase.ts
export interface GetOrderResponse {
    orderId: string;
    buyerId: string;
    status: string;
    totalAmount: number; // En centimes FCFA
    totalAmountInFCFA: number;
    totalItems: number;
    uniqueSellers: string[];
    buyerPhone: string;
    buyerEmail: string;
    relayPointId: string;
    createdAt: Date | string;
    updatedAt: Date | string;
    items: OrderItemResponse[];
}

export interface AdminOrderEscrowResponse {
    sellerId: string;
    escrowId: string;
    itemCount: number;
    totalAmountForSeller: number;
    totalAmountForSellerInFCFA: number;
    escrow: {
        id: string;
        status: string;
        amount: number;
        amountInFCFA: number;
        deliveryIds: string[];
        fundsLockedAt?: Date | string | null;
        underReviewAt?: Date | string | null;
        readyForSettlementAt?: Date | string | null;
        settlementStartedAt?: Date | string | null;
        settledAt?: Date | string | null;
        createdAt: Date | string;
        updatedAt: Date | string;
    };
    items: Array<OrderItemResponse & {
        discountAmountInFCFA?: number;
    }>;
}

export interface AdminOrderDetailResponse extends GetOrderResponse {
    escrows: AdminOrderEscrowResponse[];
}

// Alias pour compatibilité avec le code existant
export type Transaction = OrderSummaryResponse;
export type OrderItem = OrderItemResponse;

// ============================================
// PAYMENTS (payments-service)
// Basé sur les DTOs EXACTS du backend (PaymentResponse, GetPaymentsResponse)
// ============================================

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
export type PaymentMethod = 'orange_money' | 'mtn_momo';

// PaymentResponse - DTO exact du backend (GET /payments)
// Correspond EXACTEMENT à PaymentResponse dans get-payments.use-case.ts
export interface PaymentResponse {
    id: string;
    reference: string;
    orderId: string;
    userId: string;
    amount: number; // En centimes FCFA
    currency: string; // 'XAF' par défaut
    phoneNumber?: string;
    paymentMethod: PaymentMethod;
    attemptCount?: number;
    externalPaymentId?: string;
    metadata?: Record<string, unknown>;
    status: PaymentStatus;
    description?: string;
    createdAt: Date | string;
    updatedAt: Date | string;
}

// GetPaymentsResponse - DTO exact du backend (GET /payments)
// Correspond EXACTEMENT à GetPaymentsResponse dans get-payments.use-case.ts
export interface GetPaymentsResponse {
    payments: PaymentResponse[];
    pagination: {
        total: number;
        limit: number;
        offset: number;
        hasMore: boolean;
    };
}

// ============================================
// PACKAGES & DELIVERIES (logistics-service)
// ============================================

export type PackageStatus = 'CREATED' | 'DELIVERED' | 'RETURNED';
export type DeliveryStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';
export type StepStatus = 'pending' | 'active' | 'completed' | 'failed' | 'skipped';
export type HandlerType = 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';

export interface Package {
    id: string;
    code: string; // tracking code
    orderId: string;
    sellerId: string;
    buyerId: string;
    initialRelayPointId?: string;
    finalRelayPointId?: string;
    weightGrams: number;
    heightCm: number;
    widthCm: number;
    description?: string;
    qrCodePath?: string;
    status: PackageStatus;
    createdAt: string;
    updatedAt: string;
}

// Delivery - Basé sur le schema EXACT (deliveries.schema.ts)
// Correspond EXACTEMENT au type Delivery du schema Drizzle
export interface Delivery {
    id: string;
    packageId: string;
    status: DeliveryStatus; // 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
    createdAt: Date | string;
    startedAt?: Date | string | null;
    estimatedEnd?: Date | string | null;
    completedAt?: Date | string | null;
    updatedAt: Date | string;
}

export interface DeliveryStep {
    id: string;
    deliveryId: string;
    previousStepId?: string;
    nextStepId?: string;
    handlerType: HandlerType;
    handlerId: string;
    recipientType: HandlerType;
    recipientId: string;
    isMandatory: boolean;
    description?: string;
    relayPointId?: string;
    customLocation?: string;
    status: StepStatus;
    location?: string;
    coordinates?: string;
    notes?: string;
    imageUrl?: string;
    signature?: string;
    createdAt: string;
    startedAt?: string;
    completedAt?: string;
}

export interface ActorDeliveryStepSummary {
    deliveryId: string;
    stepId: string;
    previousStepId?: string | null;
    nextStepId?: string | null;
    stepStatus: StepStatus;
    stepDescription?: string | null;
    stepStartedAt?: string | null;
    stepCompletedAt?: string | null;
    stepCreatedAt?: string | null;
    stepHandlerType: HandlerType;
    stepHandlerId: string;
    stepRecipientType: HandlerType;
    stepRecipientId: string;
    stepRelayPointId?: string | null;
    stepCustomLocation?: string | null;
    stepIsMandatory: boolean;
    sequence: number;
    handlerLabel: string;
    recipientLabel: string;
    relayPointName?: string | null;
    relayPointCity?: string | null;
    relayPointAddress?: string | null;
}

export interface ActorDeliverySummary {
    deliveryId: string;
    deliveryStatus: DeliveryStatus;
    deliveryCreatedAt: string;
    deliveryStartedAt?: string | null;
    deliveryEstimatedEnd?: string | null;
    deliveryCompletedAt?: string | null;
    packageId: string;
    packageCode: string;
    packageDescription?: string | null;
    packageWeightGrams: number;
    packageHeightCm: number;
    packageWidthCm: number;
    packageStatus: PackageStatus;
    packageSellerId: string;
    packageBuyerId: string;
    packageInitialRelayPointId?: string | null;
    packageFinalRelayPointId?: string | null;
    packageInitialRelayPointName?: string | null;
    packageFinalRelayPointName?: string | null;
    currentStep?: ActorDeliveryStepSummary | null;
    focusStep?: ActorDeliveryStepSummary | null;
    steps: ActorDeliveryStepSummary[];
}

export interface TransportTaskSummary {
    deliveryId: string;
    deliveryStatus: DeliveryStatus;
    packageId: string;
    packageCode: string;
    packageDescription?: string | null;
    packageWeightGrams: number;
    packageHeightCm: number;
    packageWidthCm: number;
    packageStatus: PackageStatus;
    stepId: string;
    stepStatus: StepStatus;
    stepDescription?: string | null;
    fromRelayPointId: string;
    fromRelayPointName: string;
    fromRelayPointCity: string;
    toRelayPointId: string;
    toRelayPointName: string;
    toRelayPointCity: string;
    authority:
        | { mode: 'agency'; agencyId: string; agencyName?: string | null }
        | { mode: 'claim' };
    priceFcfa: number;
    paidBy: 'BUYER' | 'SELLER' | 'FREE';
}

// ============================================
// HELPER TYPES
// ============================================

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    currentPage?: number;
    pageSize?: number;
    totalPages?: number;
}

export interface ApiError {
    message: string;
    statusCode: number;
    error?: string;
}
