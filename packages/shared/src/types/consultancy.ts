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
