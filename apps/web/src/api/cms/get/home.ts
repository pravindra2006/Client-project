import type {
  CategoryDto,
  CompanyIdentitySettings,
  GalleryItemDto,
  HomepageSectionDto,
  ProductDto,
  TestimonialDto,
} from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface HomeCmsResponse {
  configured: boolean;
  identity: CompanyIdentitySettings;
  categories: CategoryDto[];
  sections: HomepageSectionDto[];
  featuredProducts: ProductDto[];
  galleryItems: GalleryItemDto[];
  testimonials: TestimonialDto[];
}

export async function fetchCmsHome(): Promise<HomeCmsResponse> {
  const { data } = await apiFetch<HomeCmsResponse>("/api/cms/home");
  return data;
}
