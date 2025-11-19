// ============================================
// MODELS CENTRALISÉS - SOURCE UNIQUE DE VÉRITÉ
// ⚠️ CES TYPES DOIVENT CORRESPONDRE EXACTEMENT AU BACKEND
// ============================================

// ============================================
// USERS & ROLES (users-service)
// ============================================

export interface Role {
    id: number;
    roleName: 'admin' | 'user' | 'transporter' | 'relay_point_representative' | 'agency_owner';
    description?: string;
}

export interface User {
    id: string;
    email: string;
    username?: string;
    phone?: string;
    profilePicture?: string;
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
    capacityWeight: number; // En grammes
    capacityHeight: string;
    capacityWidth: string;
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
    pricePerKgFCFA: number;
    maxWeightKg: number;
    estimatedDays?: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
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
    weight?: number;
    length?: number;
    thickness?: number;
    freeDelivery: boolean;
    acceptHandDelivery: boolean;
    currency?: string;
    priceDisplayMode: string; // 'without_commission' | 'with_commission'
    sellerDepositRelayPointIds: string[];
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

export interface Delivery {
    id: string;
    packageId: string;
    status: DeliveryStatus;
    createdAt: string;
    startedAt?: string;
    estimatedEnd?: string;
    completedAt?: string;
    updatedAt: string;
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
