import type { CategoryDto, ProductDto } from "./catalog";
import type {
  CmsPageDto,
  GalleryItemDto,
  HomepageSectionDto,
  NavigationItemDto,
  TestimonialDto,
} from "./cms";
import type {
  ConsultancyConfigSettings,
  ConsultationBookingDto,
  LessonDto,
  LessonResourceDto,
  LiveClassDto,
  ModuleDto,
  PackageDto,
  VendorDirectoryItemDto,
} from "./consultancy";
import type {
  ActivityLogDto,
  AdminUserRowDto,
  AdminUsersStats,
  EnquiryDto,
  EnrollmentDto,
  PaymentDto,
  UserSummaryDto,
  WebhookEventDto,
} from "./operations";

export interface AdminOverviewData {
  totalProducts: number;
  newEnquiries: number;
  activePaidStudents: number;
  monthlyRevenueInr: number;
  upcomingLiveClasses: number;
  recentLogs: ActivityLogDto[];
}

export interface AdminCmsPayload {
  homepageSections: HomepageSectionDto[];
  siteSettings: Array<{ key: string; valueJson: Record<string, unknown> }>;
  navigationItems: NavigationItemDto[];
  cmsPages: CmsPageDto[];
  testimonials: TestimonialDto[];
  galleryItems: GalleryItemDto[];
}

export interface AdminProductsPayload {
  categories: CategoryDto[];
  products: ProductDto[];
}

export interface AdminEnquiriesPayload {
  enquiries: EnquiryDto[];
}

export interface AdminConsultancyPayload {
  consultancyConfig: ConsultancyConfigSettings;
  packages: PackageDto[];
  modules: ModuleDto[];
  lessons: LessonDto[];
  resources: LessonResourceDto[];
  suppliers: VendorDirectoryItemDto[];
  liveClasses: LiveClassDto[];
  bookings: ConsultationBookingDto[];
  consultancyLeads?: EnquiryDto[];
}

export interface AdminStudentsPayload {
  students: UserSummaryDto[];
  enrollments: EnrollmentDto[];
  packages: Array<{ id: string; name: string; validityDays: number | null }>;
}

export interface AdminPaymentsPayload {
  payments: PaymentDto[];
  webhookEvents: WebhookEventDto[];
}

export interface AdminUsersPayload {
  users: AdminUserRowDto[];
  activityLogs: ActivityLogDto[];
  stats: AdminUsersStats;
}
