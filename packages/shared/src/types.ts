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
  bank_account_name?: string;
  bank_name?: string;
  bank_account_number?: string;
  bank_ifsc?: string;
  upi_number?: string;
  upi_apps?: string;
  terms_conditions?: string[];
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

export interface VendorTeaserDto {
  id: string;
  city: string;
  state: string;
  category: string;
  specialtySummary: string;
  lockedPhonePreview: string;
  lockedSocialPreview: string;
  isVerified: boolean;
}

export interface ConsultancyConfigSettings {
  brandTitle?: string;
  brandSubtitle?: string;
  backToStoreLabel?: string;
  headerLoginLabel?: string;
  headerPlansLabel?: string;
  heroEyebrow?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  heroPrimaryCtaLabel?: string;
  heroSecondaryCtaLabel?: string;
  benefitsHeading?: string;
  benefitsList?: string[];
  ledgerEyebrow?: string;
  ledgerHeading?: string;
  cityFilterAllLabel?: string;
  lockedContactLabel?: string;
  previewRowLimit?: number;
  plansEyebrow?: string;
  plansHeading?: string;
  packagesPageEyebrow?: string;
  packagesPageHeading?: string;
  packagesPageSubheading?: string;
  portalLockedTitle?: string;
  portalLockedDescription?: string;
  portalLockedCtaLabel?: string;
  portalWelcomeHeading?: string;
  enableCsvExport?: boolean;
  footerTitle?: string;
}

export interface VendorDirectoryItemDto {
  id: string;
  supplierName: string;
  category: string;
  city: string | null;
  state: string | null;
  contactPerson: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  email: string | null;
  instagramHandle: string | null;
  youtubeHandle: string | null;
  websiteUrl: string | null;
  supplySpecialty: string | null;
  moqNotes: string | null;
  rating: number | null;
  isVerified: boolean;
}
