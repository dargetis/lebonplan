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

/** Rôles qui déclenchent le choix de contexte après login (SPEC §2). */
export type AppSessionRoleName = UserRole.TRANSPORTER | UserRole.RELAY_POINT_REPRESENTATIVE;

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
    licenseNumber?: string;
    metadata?: Record<string, any>;
    createdAt: string;
    updatedAt: string;
}

// ============================================
// TRANSPORTERS (logistics-service/transporters.schema.ts)
// ============================================

export type TransporterType = 'TAXI' | 'MOTO' | 'VELO' | 'CARGO' | 'BUS' | 'CAMION';
export type TransporterStatus = 'ENCOURSE' | 'LIBRE';

export interface Transporter {
    id: string;
    representantId: string; // User ID from users-service
    name: string;
    type: TransporterType;
    capacityWeightGrams: number;
    capacityHeightCm: number;
    capacityWidthCm: number;
    zones: string;
    phoneNumber?: string;
    email?: string;
    licenseNumber?: string;
    vehicleInfo?: string;
    status: TransporterStatus;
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
    contactPhone?: string;
    contactEmail?: string;
    status: RelayPointStatus;
    openingHours?: string;
    specialInstructions?: string;
    createdAt: string;
    updatedAt: string;
}

// ============================================
// AGENCY PRICINGS (logistics-service/agency-pricings.schema.ts)
// ============================================

export interface AgencyPricing {
    id: string;
    agencyId: string; // FK → agencies
    fromRelayPointId: string; // FK → relay_points
    toRelayPointId: string; // FK → relay_points
    pricePerGramFCFA: number;
    maxWeightGrams: number;
    estimatedDays?: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

// ============================================
// PRICING REVISIONS (payments-service/pricing_versions)
// ============================================

export type PricingFamily =
    | 'ANNOUNCEMENT_PRICING'
    | 'PAYMENT_PROVIDER_PRICING'
    | 'TRANSPORTER_PRICING'
    | 'RELAY_POINT_PRICING'
    | 'AGENCY_ROUTE_PRICING'
    | 'PAYOUT_PROVIDER_PRICING';

export type PricingScopeType = 'GLOBAL' | 'AGENCY';
export type PricingRevisionStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface PricingDefaultTier {
    id: string;
    minValueFcfa: number;
    maxValueFcfa: number | null;
}

export interface AnnouncementPricingRules {
    currency: 'XAF';
    tiers: Array<{
        default: PricingDefaultTier & {
            platformPercent: number;
        };
        byCategory: Array<{
            categoryId: string;
            platformPercent: number;
        }>;
    }>;
}

export interface PaymentProviderPricingRules {
    currency: 'XAF';
    providers: Array<{
        provider: 'MOMO' | 'OM';
        paymentPercent: number;
    }>;
}

export interface TransporterPricingRules {
    currency: 'XAF';
    distanceUnit: 'KM';
    tiers: Array<{
        default: PricingDefaultTier & {
            pricePerKmFcfa: number;
        };
        byCategory: Array<{
            categoryId: string;
            pricePerKmFcfa: number;
        }>;
    }>;
}

export interface RelayPointPricingRules {
    currency: 'XAF';
    tiers: Array<{
        default: PricingDefaultTier & {
            relayPercent: number;
        };
        byCategory: Array<{
            categoryId: string;
            relayPercent: number;
        }>;
    }>;
}

export interface AgencyRoutePricingRules {
    currency: 'XAF';
    routeKey: string;
    packageTypes: Array<{
        packageType: 'FRAGILE' | 'HEAVY' | 'BULKY';
        tiers: Array<{
            default: PricingDefaultTier & {
                agencyPercent: number;
            };
            byCategory: Array<{
                categoryId: string;
                agencyPercent: number;
            }>;
        }>;
    }>;
}

export interface PayoutProviderPricingRules {
    currency: 'XAF';
    minimumPayoutFcfa: number;
    providers: Array<{
        provider: 'MOMO' | 'OM';
        payoutPercent: number;
    }>;
}

export type PricingRulesByFamily = {
    ANNOUNCEMENT_PRICING: AnnouncementPricingRules;
    PAYMENT_PROVIDER_PRICING: PaymentProviderPricingRules;
    TRANSPORTER_PRICING: TransporterPricingRules;
    RELAY_POINT_PRICING: RelayPointPricingRules;
    AGENCY_ROUTE_PRICING: AgencyRoutePricingRules;
    PAYOUT_PROVIDER_PRICING: PayoutProviderPricingRules;
};

export interface PricingRevisionSummary {
    id: string;
    family: PricingFamily;
    scopeType: PricingScopeType;
    scopeId: string | null;
    revision: number;
    status: PricingRevisionStatus;
    createdAt: string;
    createdBy: string;
    updatedAt: string;
    updatedBy: string;
    publishedAt: string | null;
    publishedBy: string | null;
}

export interface PricingRevisionDetail extends PricingRevisionSummary {
    rules: PricingRulesByFamily[PricingFamily];
}

export interface PricingRevisionPicker {
    publishedRevisionId: string | null;
    revisions: PricingRevisionSummary[];
}

export interface InitializeDefaultPricingResponse {
    mode: 'INITIALIZE' | 'RESET';
    deletedVersionsCount: number;
    createdVersions: PricingRevisionSummary[];
    warning?: string;
}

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
    paymentMethod: PaymentMethod;
    externalPaymentId?: string;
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

export type PackageStatus = 'CREATED' | 'DEPOSITED' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED';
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

// ============================================
// MY DELIVERIES - Response types (GET /deliveries/my-steps)
// ============================================

export interface MyDeliveryStep {
    // Step information
    stepId: string;
    stepStatus: StepStatus;
    stepDescription?: string;
    stepStartedAt?: string;
    stepCompletedAt?: string;
    stepHandlerType: HandlerType;
    stepHandlerId: string;
    stepRecipientType: HandlerType;
    stepRecipientId: string;
    stepRelayPointId?: string;

    // Delivery information
    deliveryId: string;
    deliveryStatus: DeliveryStatus;
    deliveryEstimatedEnd?: string;

    // Package information
    packageId: string;
    packageCode: string;
    packageWeightGrams: number;
    packageHeightCm: number;
    packageWidthCm: number;
    packageStatus: PackageStatus;
    packageSellerId: string;
    packageBuyerId: string;

    // Relay point information (if available)
    relayPointName?: string;
    relayPointAddress?: string;
    relayPointCity?: string;
}

// ============================================
// MY RELAY POINT - Response types (GET /packages/at-relay-point/:id)
// ============================================

export interface PackageAtRelayPoint {
    // Package information
    packageId: string;
    packageCode: string;
    packageWeightGrams: number;
    packageHeightCm: number;
    packageWidthCm: number;
    packageStatus: PackageStatus;
    packageDescription?: string;
    packageSellerId: string;
    packageBuyerId: string;

    // Delivery information
    deliveryId: string;
    deliveryStatus: DeliveryStatus;
    deliveryEstimatedEnd?: string;

    // Step information
    stepId: string;
    stepStatus: StepStatus;
    stepDescription?: string;
    stepStartedAt?: string;
    stepCompletedAt?: string;
    stepHandlerType: HandlerType;
    stepRecipientType: HandlerType;

    // Relay point information
    relayPointName?: string;
    relayPointAddress?: string;
    relayPointCity?: string;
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
