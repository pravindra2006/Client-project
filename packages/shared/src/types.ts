export type UserRole = "student" | "admin" | "super_admin";
export type UserStatus = "active" | "suspended";
export type ProductStatus = "draft" | "published" | "archived";
export type EnquiryStatus = "new" | "contacted" | "quoted" | "won" | "lost";
export type EnrollmentStatus = "active" | "expired" | "revoked";
export type PaymentStatus =
  "created" | "authorized" | "captured" | "failed" | "refunded";
export type ResourceType = "pdf" | "spreadsheet" | "video" | "link";
export type LiveClassStatus = "scheduled" | "live" | "completed" | "cancelled";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type NavVertical = "main" | "consultancy" | "footer";

export interface ApiSuccessResponse<T, M = Record<string, unknown>> {
  success: true;
  data: T;
  meta?: M;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T, M = Record<string, unknown>> =
  ApiSuccessResponse<T, M> | ApiErrorResponse;

export interface CompanyIdentitySettings {
  business_name?: string;
  established_year?: number;
  founder?: string;
  phone?: string;
  whatsapp?: string;
  primary_email?: string;
  secondary_email?: string;
  working_hours?: string;
  palda_address?: string;
  machal_address?: string;
  logo_url?: string;
}

export interface NavigationItemDto {
  id: string;
  vertical: NavVertical;
  parentId: string | null;
  label: string;
  href: string;
  sortOrder: number;
  isVisible: boolean;
  openInNewTab: boolean;
}

export interface HomepageSectionDto {
  id: string;
  sectionKey: string;
  title: string;
  contentJson: Record<string, unknown>;
  sortOrder: number;
  isVisible: boolean;
}

export interface CategoryDto {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  altText: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductDto {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  sku: string;
  fragranceFamily: string;
  industries: string[];
  shortDescription: string | null;
  description: string | null;
  moq: string;
  packagingSizes: string[];
  specificationsJson: Record<string, unknown>;
  imagesJson: Array<{ url: string; alt: string }>;
  priceInr: number | null;
  showPrice: boolean;
  isFeatured: boolean;
  status: ProductStatus;
}

export interface GalleryItemDto {
  id: string;
  title: string;
  caption: string | null;
  altText: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  category: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface TestimonialDto {
  id: string;
  clientName: string;
  companyName: string;
  location: string | null;
  quote: string;
  rating: number;
  isVerified: boolean;
  sortOrder: number;
  isVisible: boolean;
}

export interface PackageDto {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  priceInr: number;
  validityDays: number | null;
  featuresJson: string[];
  consultationCredits: number;
  liveClassQuota: number;
  sortOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  moduleIds?: string[];
}
