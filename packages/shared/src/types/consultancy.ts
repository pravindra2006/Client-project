import type { BookingStatus, LiveClassStatus, ResourceType } from "./common";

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
  bundleLabel?: string | null;
  unlockAllCategories?: boolean;
  includedCategoryIds?: string[];
  includedCategoryNames?: string[];
  includeMarketingSocial?: boolean;
  allowCsvExport?: boolean;
  moduleIds?: string[];
  packageModules?: Array<{ moduleId: string }>;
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

export type ConsultancyIconKey =
  | "sparkles"
  | "package"
  | "layers"
  | "leaf"
  | "share2"
  | "globe"
  | "cog"
  | "shield"
  | "briefcase"
  | "palette"
  | "truck"
  | "megaphone";

export interface ConsultancyVendorCategory {
  id: string;
  name: string;
  shortTag?: string;
  priceLabel?: string;
  turnaround?: string;
  description: string;
  icon: ConsultancyIconKey;
  badge?: string;
  highlights?: string[];
  addToFormChecklist?: boolean;
  isVisible: boolean;
  sortOrder: number;
}

export interface ConsultancyServiceItem {
  id: string;
  title: string;
  category: string;
  priceLabel?: string;
  turnaround?: string;
  badge?: string;
  description: string;
  deliverables?: string[];
  icon: ConsultancyIconKey;
  ctaLabel?: string;
  addToFormChecklist?: boolean;
  isVisible: boolean;
  sortOrder: number;
}

export type ConsultancyFormFieldType =
  | "checkbox_group"
  | "checkbox"
  | "select"
  | "radio"
  | "text"
  | "tel"
  | "email"
  | "textarea";

export interface ConsultancyFormOption {
  id: string;
  label: string;
  description?: string;
  isVisible: boolean;
  sortOrder: number;
}

export interface ConsultancyFormField {
  id: string;
  key: string;
  label: string;
  type: ConsultancyFormFieldType;
  placeholder?: string;
  helpText?: string;
  required: boolean;
  width: "half" | "full";
  isVisible: boolean;
  sortOrder: number;
  syncVendorCategories?: boolean;
  options?: ConsultancyFormOption[];
}

export interface ConsultancyFormConfig {
  eyebrow?: string;
  heading?: string;
  description?: string;
  submitLabel?: string;
  successHeading?: string;
  successMessage?: string;
  enableWhatsappHandoff?: boolean;
  whatsappNumber?: string;
  whatsappButtonLabel?: string;
  fields: ConsultancyFormField[];
}

export type ConsultancySectionType =
  | "hero"
  | "vendor_categories"
  | "services_catalog"
  | "consultancy_form"
  | "directory_ledger"
  | "plans"
  | "checklist"
  | "faq"
  | "rich_text"
  | "cta_banner";

export interface ConsultancyChecklistItem {
  id: string;
  title: string;
  description?: string;
  badge?: string;
  isVisible: boolean;
}

export interface ConsultancyFaqItem {
  id: string;
  question: string;
  answer: string;
  isVisible: boolean;
}

export interface ConsultancyLedgerColumns {
  showCity?: boolean;
  showCategory?: boolean;
  showSpecialty?: boolean;
  showContact?: boolean;
  showVerifiedBadge?: boolean;
  showCityFilter?: boolean;
  showCategoryFilter?: boolean;
}

export interface ConsultancyCategoryDisplay {
  showVendorCounts?: boolean;
  showHighlights?: boolean;
  showSelectAction?: boolean;
  columns?: 2 | 3 | 4;
}

export interface ConsultancySection {
  id: string;
  type: ConsultancySectionType;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  body?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  badgeText?: string;
  tone?: "ivory" | "surface" | "indigo" | "champagne";
  isVisible: boolean;
  sortOrder: number;
  items?: ConsultancyChecklistItem[];
  faqs?: ConsultancyFaqItem[];
  ledgerColumns?: ConsultancyLedgerColumns;
  categoryDisplay?: ConsultancyCategoryDisplay;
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
  categoryFilterAllLabel?: string;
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
  vendorCategories?: ConsultancyVendorCategory[];
  services?: ConsultancyServiceItem[];
  formConfig?: ConsultancyFormConfig;
  sections?: ConsultancySection[];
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
  isActive?: boolean;
}

export interface LessonResourceDto {
  id: string;
  lessonId: string;
  moduleId: string;
  title: string;
  resourceType: ResourceType;
  storagePath?: string | null;
  externalUrl?: string | null;
}

export interface LessonDto {
  id: string;
  moduleId: string;
  title: string;
  durationMinutes: number | null;
  videoPath: string | null;
  contentMd: string | null;
  sortOrder: number;
  isPublished: boolean;
  resources?: LessonResourceDto[];
}

export interface ModuleDto {
  id: string;
  moduleNumber: number;
  title: string;
  summary: string | null;
  sortOrder: number;
  isPublished: boolean;
  lessons?: LessonDto[];
}

export interface LiveClassDto {
  id: string;
  packageId: string;
  title: string;
  description: string | null;
  instructorName?: string | null;
  scheduledAt: string;
  durationMinutes: number;
  meetingUrl: string;
  status: LiveClassStatus;
}

export interface ConsultationBookingDto {
  id: string;
  userId: string;
  enrollmentId: string;
  slotAt: string;
  topic: string;
  notes: string | null;
  meetingUrl: string | null;
  status: BookingStatus;
}
