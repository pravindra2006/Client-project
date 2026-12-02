import type { CategoryDto } from "./catalog";
import type { ConsultancyConfigSettings } from "./consultancy";
import type { MediaType, NavVertical } from "./common";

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

export interface CmsPageDto {
  id: string;
  slug: string;
  vertical: "main" | "consultancy" | string;
  title: string;
  contentJson: Record<string, unknown>;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl?: string | null;
  isPublished: boolean;
}

export interface GalleryItemDto {
  id: string;
  title: string;
  caption: string | null;
  altText: string;
  mediaUrl: string;
  mediaType: MediaType;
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

export interface MainShellData {
  configured: boolean;
  identity: CompanyIdentitySettings;
  consultancyConfig?: ConsultancyConfigSettings;
  mainNav: NavigationItemDto[];
  footerNav: NavigationItemDto[];
  consultancyNav?: NavigationItemDto[];
  categories: CategoryDto[];
}
