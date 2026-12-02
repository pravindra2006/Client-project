import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type {
  CategoryDto,
  HomepageSectionDto,
  ProductDto,
} from "@devashish/shared";
import { ProductB2BCard } from "@/components/main";
import { EmptyState, SectionHeader } from "@/components/ui";
import { readSectionArray, readSectionString } from "./section-helpers";

export function HomeCategoriesSection({
  section,
  categories,
}: {
  section: HomepageSectionDto;
  categories: CategoryDto[];
}) {
  const c = section.contentJson ?? {};
  return (
    <section className="border-b border-border-subtle bg-ivory py-16">
      <div className="section-container space-y-8">
        <SectionHeader
          eyebrow="Product Collections"
          title={readSectionString(c, "headline") ?? section.title}
          className="border-b border-border-subtle pb-4"
          actions={
            <Link
              to="/products"
              className="text-sm font-semibold text-champagne hover:underline"
            >
              All 107 Formulations &rarr;
            </Link>
          }
        />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {categories
            .filter((cat) => !cat.parentId)
            .map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category=${encodeURIComponent(cat.slug)}`}
                className="group card-hover-lift overflow-hidden surface-card"
              >
                {cat.imageUrl ? (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-champagne-soft">
                    <img
                      src={cat.imageUrl}
                      alt={cat.altText || cat.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                ) : null}
                <div className="p-5">
                  <h3 className="font-serif text-xl font-semibold text-charcoal transition-colors group-hover:text-champagne">
                    {cat.name}
                  </h3>
                  {cat.description ? (
                    <p className="mt-1.5 text-xs text-muted line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  ) : null}
                </div>
              </Link>
            ))}
        </div>
      </div>
    </section>
  );
}

export function HomeIndustriesSection({
  section,
}: {
  section: HomepageSectionDto;
}) {
  const c = section.contentJson ?? {};
  const items = readSectionArray(c, "items");

  return (
    <section className="border-b border-border-subtle bg-surface py-16">
      <div className="section-container">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="eyebrow-label text-champagne">
              Industrial Applications
            </p>
            <h2 className="font-serif text-3xl font-semibold text-charcoal">
              {readSectionString(c, "headline") ?? section.title}
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              Every base substrate reacts differently to heat, high pH alkali,
              and water dilution. Select an industry to filter tested compounds
              calibrated for your line.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {items.map((item, idx) => {
              const label = typeof item === "string" ? item : "";
              if (!label) return null;
              return (
                <Link
                  key={idx}
                  to={`/products?industry=${encodeURIComponent(label)}`}
                  className="group flex items-center justify-between border-b border-border-subtle py-3.5 transition-colors hover:border-champagne"
                >
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-xs text-muted">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-medium text-charcoal group-hover:text-champagne transition-colors">
                      {label}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-muted opacity-0 transition-all group-hover:opacity-100 group-hover:text-champagne"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeFeaturedProductsSection({
  section,
  products,
}: {
  section: HomepageSectionDto;
  products: ProductDto[];
}) {
  const c = section.contentJson ?? {};
  return (
    <section className="border-b border-border-subtle bg-surface py-16">
      <div className="section-container space-y-8">
        <SectionHeader
          eyebrow="Wholesale Selection"
          title={readSectionString(c, "headline") ?? section.title}
          className="border-b border-border-subtle pb-4"
          actions={
            <Link
              to="/products?view=ratelist"
              className="text-sm font-semibold text-champagne hover:underline"
            >
              Open 107-Item Rate Sheet &rarr;
            </Link>
          }
        />
        {products.length === 0 ? (
          <EmptyState
            title="No featured formulations published yet"
            description="Publish featured B2B products in /admin/products."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductB2BCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
