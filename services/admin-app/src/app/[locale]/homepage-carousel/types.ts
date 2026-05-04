export type CarouselTargetType =
  | "NONE"
  | "ANNOUNCEMENT"
  | "ANNOUNCEMENTS"
  | "PROMOTION"
  | "CATEGORY"
  | "EXTERNAL_URL";

export const CAROUSEL_TARGET_TYPES: CarouselTargetType[] = [
  "NONE",
  "ANNOUNCEMENT",
  "ANNOUNCEMENTS",
  "PROMOTION",
  "CATEGORY",
  "EXTERNAL_URL",
];

export interface CarouselSlide {
  id: string;
  title?: string | null;
  subtitle?: string | null;
  description?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  backgroundImageUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
  targetType: CarouselTargetType;
  announcementIds: string[];
  promotionId?: string | null;
  categoryId?: string | null;
  externalUrl?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/** État du formulaire (form fields toujours strings → conversion au submit). */
export interface SlideFormState {
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  imageFile: File | null;
  mobileImageUrl: string;
  mobileImageFile: File | null;
  backgroundImageUrl: string;
  backgroundImageFile: File | null;
  displayOrder: string;
  isActive: boolean;
  targetType: CarouselTargetType;
  announcementIds: string[];
  promotionId: string;
  categoryId: string;
  externalUrl: string;
  startsAt: string;
  endsAt: string;
}

export const EMPTY_FORM: SlideFormState = {
  title: "",
  subtitle: "",
  description: "",
  imageUrl: "",
  imageFile: null,
  mobileImageUrl: "",
  mobileImageFile: null,
  backgroundImageUrl: "",
  backgroundImageFile: null,
  displayOrder: "0",
  isActive: true,
  targetType: "NONE",
  announcementIds: [],
  promotionId: "",
  categoryId: "",
  externalUrl: "",
  startsAt: "",
  endsAt: "",
};

export const TARGET_LABELS: Record<CarouselTargetType, string> = {
  NONE: "Aucun rattachement",
  ANNOUNCEMENT: "Une annonce",
  ANNOUNCEMENTS: "Plusieurs annonces",
  PROMOTION: "Promotion",
  CATEGORY: "Catégorie",
  EXTERNAL_URL: "Lien externe",
};
