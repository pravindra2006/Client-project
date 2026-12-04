import type {
  EnquiryStatus,
  EnrollmentStatus,
  PaymentStatus,
  UserRole,
  UserStatus,
} from "./common";

export interface EnquiryDto {
  id: string;
  name: string;
  companyName: string;
  businessType: string;
  email: string;
  phone: string;
  whatsapp: string | null;
  city: string | null;
  productsJson?: unknown;
  quantityReq: string | null;
  message: string | null;
  status: EnquiryStatus;
  internalNotes: string | null;
  sourcePage: string | null;
  createdAt: string;
}

export interface EnrollmentDto {
  id: string;
  userId: string;
  packageId: string;
  paymentId: string | null;
  status: EnrollmentStatus;
  startsAt: string;
  expiresAt: string | null;
  notes: string | null;
  package?: { name: string };
}

export interface PaymentDto {
  id: string;
  userId: string;
  packageId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  verifiedAt: string | null;
  refundedAt: string | null;
  createdAt: string;
}

export interface WebhookEventDto {
  id: string;
  eventId: string;
  eventType: string;
  processedAt: string;
  createdAt: string;
}

export interface ActivityLogDto {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface UserSummaryDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  companyName: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export type SignInMethod = "google" | "email" | "mixed";

/** Full row for the admin "Users & Logins" screen. */
export interface AdminUserRowDto extends UserSummaryDto {
  emailVerified: boolean;
  signInMethod: SignInMethod;
  providers: string[];
  lastLoginAt: string | null;
  lastLoginIp: string | null;
  isOnline: boolean;
}

export interface AdminUsersStats {
  totalUsers: number;
  googleUsers: number;
  emailUsers: number;
  onlineNow: number;
  activeMembers: number;
  suspendedUsers: number;
}

export interface StudentMeData {
  user: {
    id: string;
    email: string;
    name: string;
    phone?: string | null;
    role?: UserRole;
  };
  unlocked: boolean;
  activeEnrollments: Array<{
    id: string;
    expiresAt: string | null;
    package: { name: string };
  }>;
  unlockedModuleCount: number;
  totalConsultationCredits: number;
  earliestExpiry: string | null;
  totalLessons: number;
  completedLessonsCount: number;
  payments: PaymentDto[];
}
