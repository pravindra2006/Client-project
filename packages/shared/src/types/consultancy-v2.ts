import type {
  ConsultancyFormConfig,
  ConsultancySection,
  ConsultancyVendorCategory,
  PackageDto,
  VendorDirectoryItemDto,
} from "./consultancy";

export type StudioRole =
  | "super_admin"
  | "admin"
  | "content_manager"
  | "vendor_manager"
  | "crm_operator"
  | "learning_manager"
  | "customer"
  | "organization_member";

export type LeadPipelineStatus =
  "new" | "contacted" | "quoted" | "won" | "lost";

export type SampleStatus =
  "not_requested" | "requested" | "received" | "approved" | "rejected";

export type AnalyticsEventName =
  | "consultancy_page_view"
  | "service_selected"
  | "service_removed"
  | "match_preview_opened"
  | "city_filter_changed"
  | "consultancy_lead_started"
  | "consultancy_lead_submitted"
  | "package_recommended"
  | "checkout_started"
  | "payment_success"
  | "business_navigator_started"
  | "business_navigator_completed";

export interface ServiceCategoryDto extends ConsultancyVendorCategory {
  slug: string;
  isActive: boolean;
  verifiedVendorCount: number;
}

export interface ServiceOfferingDto {
  id: string;
  categoryId: string;
  slug: string;
  title: string;
  description: string | null;
  priceMinor: number | null;
  priceLabel: string | null;
  turnaround: string | null;
  deliverablesJson: string[];
  sortOrder: number;
  isVisible: boolean;
  isActive: boolean;
}

export interface MatchPreviewVendorDto {
  id: string;
  displayName: string;
  city: string;
  state: string;
  category: string;
  categoryId: string | null;
  specialty: string;
  moqNotes: string | null;
  capacityNotes: string | null;
  isVerified: boolean;
  contactLocked: true;
}

export interface MatchPreviewResponse {
  totalMatched: number;
  cities: string[];
  vendors: MatchPreviewVendorDto[];
  recommendedPackage: RecommendedPackageDto | null;
  alternativeCategories: Array<{
    id: string;
    name: string;
    shortTag?: string;
    verifiedVendorCount: number;
  }>;
}

export interface RecommendedPackageDto {
  package: PackageDto;
  eligibleVendorCount: number;
  unlockedModuleCount: number;
  reason: string;
}

export interface ConsultancyBootstrapData {
  publishedVersion: number;
  publishedAt: string | null;
  isPreviewDraft: boolean;
  sections: ConsultancySection[];
  categories: ServiceCategoryDto[];
  formConfig: ConsultancyFormConfig;
  packages: PackageDto[];
  totalVerifiedVendors: number;
  cities: string[];
  benefitsHeading: string;
  benefitsList: string[];
}

export interface PageRevisionDto {
  id: string;
  pageId: string;
  version: number;
  blocksJson: ConsultancySection[];
  formJson: ConsultancyFormConfig;
  metaJson: Record<string, unknown>;
  changelog: string | null;
  status: string;
  publishedBy: string | null;
  publishedAt: string;
}

export interface ConsultancyPageStateDto {
  id: string;
  slug: string;
  title: string;
  draftVersion: number;
  publishedRevisionId: string | null;
  draftBlocksJson: ConsultancySection[];
  draftFormJson: ConsultancyFormConfig;
  draftMetaJson: Record<string, unknown>;
  revisions: PageRevisionDto[];
}

export interface LeadAnswerItemDto {
  id?: string;
  fieldKey: string;
  fieldLabel: string;
  fieldType: string;
  valueJson: unknown;
}

export interface QuotationItemDto {
  id?: string;
  description: string;
  quantityLabel?: string | null;
  amountPaise: number;
  sortOrder: number;
}

export interface QuotationDto {
  id: string;
  quoteNumber: string;
  leadId: string;
  title: string;
  status: "draft" | "sent" | "accepted" | "rejected";
  totalPaise: number;
  validUntil: string | null;
  notes: string | null;
  createdAt: string;
  items: QuotationItemDto[];
}

export interface LeadStatusHistoryDto {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  changedBy: string | null;
  note: string | null;
  createdAt: string;
}

export interface ConsultancyLeadDto {
  id: string;
  referenceCode: string;
  userId: string | null;
  name: string;
  companyName: string;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  city: string | null;
  businessStage: string | null;
  budgetRange: string | null;
  sourceTrack: string;
  status: LeadPipelineStatus;
  assignedTo: string | null;
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
  selections: Array<{
    id: string;
    categoryId: string | null;
    categoryName: string;
  }>;
  answers: LeadAnswerItemDto[];
  statusHistory?: LeadStatusHistoryDto[];
  quotations?: QuotationDto[];
}

export interface WhatsappTemplateItem {
  id: string;
  key:
    | "acknowledgement"
    | "followup"
    | "quote_ready"
    | "meeting_reminder"
    | "missing_details"
    | string;
  label: string;
  messageTemplate: string;
}

export interface CategoryMigrationReport {
  totalProcessed: number;
  mappedCount: number;
  unmatchedCount: number;
  duplicateCount: number;
  failedCount: number;
  createdCategories: string[];
  unmatchedVendors: Array<{
    vendorId: string;
    supplierName: string;
    legacyCategory: string;
  }>;
  duplicateMappings: Array<{ categoryName: string; mergedIntoId: string }>;
  errors: string[];
}

export interface VendorCsvImportReport {
  totalRows: number;
  importedCount: number;
  skippedDuplicates: number;
  invalidRows: Array<{
    rowNumber: number;
    supplierName: string;
    reason: string;
  }>;
}

export interface VendorShortlistItemDto {
  id: string;
  vendorId: string;
  sampleStatus: SampleStatus;
  quotedRate: string | null;
  privateNotes: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  vendor: VendorDirectoryItemDto | null;
}

export interface OnboardingMilestoneDto {
  key:
    "shortlist_three_vendors" | "complete_first_module" | "book_first_advisory";
  title: string;
  description: string;
  completed: boolean;
  currentCount: number;
  targetCount: number;
  ctaHref: string;
}

export interface ContextualUpgradePromptDto {
  additionalVendorContacts: number;
  additionalModules: number;
  additionalAdvisoryCredits: number;
  recommendedPackage: PackageDto | null;
}

export interface PortalOverviewDto {
  unlocked: boolean;
  activePlanName: string | null;
  expiresAt: string | null;
  shortlistedCount: number;
  activeEnquiriesCount: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  availableAdvisoryCredits: number;
  roadmapCompleted: boolean;
  milestones: OnboardingMilestoneDto[];
  upgradePrompt: ContextualUpgradePromptDto;
}

export interface BusinessRoadmapDto {
  businessType: string;
  businessStage: string;
  investmentBudget: string;
  indicativeBudgetNote: string;
  recommendedCategories: Array<{
    id: string;
    name: string;
    shortTag?: string;
    matchedVendors: number;
  }>;
  recommendedModules: Array<{
    id: string;
    moduleNumber: number;
    title: string;
    summary: string | null;
  }>;
  suggestedTasks: Array<{ step: number; title: string; detail: string }>;
  consultancySummary: string;
}

export interface BusinessAssessmentDto {
  id: string;
  sessionToken: string | null;
  businessType: string | null;
  businessStage: string | null;
  investmentBudget: string | null;
  operationalJson: Record<string, unknown>;
  selectedCategoryIdsJson: string[];
  answersJson: Record<string, unknown>;
  roadmapJson: BusinessRoadmapDto | Record<string, unknown>;
  currentStep: number;
  isCompleted: boolean;
  completedAt: string | null;
  updatedAt: string;
}

export interface ConversionAnalyticsDto {
  eventCounts: Record<string, number>;
  topCategories: Array<{ categorySlug: string; count: number }>;
  cityDemand: Array<{ city: string; count: number }>;
  leadStatusBreakdown: Record<string, number>;
  totalLeads: number;
  quotedLeads: number;
  wonLeads: number;
  leadToQuoteRatePct: number;
  leadToWonRatePct: number;
}
