import type { UserRole } from "@devashish/shared";

export interface PreviewTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp: number;
}

export type PreviewRow = Record<string, unknown>;

export interface PreviewDatabaseState {
  siteSettings: PreviewRow[];
  homepageSections: PreviewRow[];
  navigationItems: PreviewRow[];
  cmsPages: PreviewRow[];
  testimonials: PreviewRow[];
  galleryItems: PreviewRow[];
  categories: PreviewRow[];
  products: PreviewRow[];
  packages: PreviewRow[];
  packageModules: PreviewRow[];
  modules: PreviewRow[];
  lessons: PreviewRow[];
  lessonResources: PreviewRow[];
  supplierResources: PreviewRow[];
  liveClasses: PreviewRow[];
  consultationBookings: PreviewRow[];
  users: PreviewRow[];
  previewPasswords: Map<string, string>;
  enrollments: PreviewRow[];
  learningProgress: PreviewRow[];
  payments: PreviewRow[];
  coupons: PreviewRow[];
  webhookEvents: PreviewRow[];
  enquiries: PreviewRow[];
  activityLogs: PreviewRow[];
  organizations: PreviewRow[];
  organizationMembers: PreviewRow[];
  serviceCategories: PreviewRow[];
  services: PreviewRow[];
  vendorCategoryRelations: PreviewRow[];
  consultancyPages: PreviewRow[];
  pageRevisions: PreviewRow[];
  consultancyLeads: PreviewRow[];
  leadServiceSelections: PreviewRow[];
  leadAnswers: PreviewRow[];
  leadStatusHistory: PreviewRow[];
  quotations: PreviewRow[];
  quotationItems: PreviewRow[];
  vendorShortlists: PreviewRow[];
  businessAssessments: PreviewRow[];
  analyticsEvents: PreviewRow[];
}
