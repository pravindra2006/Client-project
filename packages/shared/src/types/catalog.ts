import type { ProductStatus } from "./common";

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
  category?: { id: string; name: string; slug: string };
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
