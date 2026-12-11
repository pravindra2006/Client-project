import { Building2 } from "lucide-react";
import { Link } from "react-router-dom";
import { buildWhatsAppLink } from "@devashish/shared";
import { fetchCmsHome } from "@/api/cms";
import {
  Button,
  CardSkeletonGrid,
  EmptyState,
  ErrorState,
  Skeleton,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { authClient, type SessionUser } from "@/lib/auth";
import {
  HomeCategoriesSection,
  HomeFeaturedProductsSection,
  HomeIndustriesSection,
} from "./HomeCatalogSections";
import {
  HomeBulkCtaSection,
  HomeGalleryTestimonialsSection,
  HomeManufacturingQcSection,
} from "./HomeFacilitySections";
import { HomeCompanyIntroSection, HomeHeroSection } from "./HomeHeroSection";

export function HomePage() {
  const { data: session } = authClient.useSession();
  const sessionUser = session?.user as SessionUser | undefined;

  const { data, loading, error, reload } = useAsyncData(
    () => fetchCmsHome(),
    [],
  );

  if (loading) {
    return (
      <div className="space-y-10 pb-16">
        <Skeleton className="h-[calc(100svh-4.5rem)] sm:h-[calc(100svh-6.5rem)] min-h-[22rem] w-full rounded-none" />
        <div className="section-container">
          <CardSkeletonGrid count={4} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16">
        <ErrorState
          title="Unable to load homepage"
          description={error}
          onRetry={reload}
        />
      </main>
    );
  }

  if (!data || !data.configured || data.sections.length === 0) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
          title="Fragrance showcase is being updated"
          description="Our wholesale collections and rate sheet are currently being refreshed. Browse our catalogue or submit a bulk enquiry."
          action={
            <Button asChild variant="primary" size="sm">
              <Link to="/products">Browse Products</Link>
            </Button>
          }
        />
      </main>
    );
  }

  const whatsappUrl = buildWhatsAppLink(data.identity.whatsapp);

  return (
    <main>
      {data.sections.map((section) => {
        switch (section.sectionKey) {
          case "hero":
            return (
              <HomeHeroSection
                key={section.id}
                section={section}
                sessionUser={sessionUser}
                galleryItems={data.galleryItems}
              />
            );
          case "company_intro":
            return (
              <HomeCompanyIntroSection key={section.id} section={section} />
            );
          case "categories":
            return (
              <HomeCategoriesSection
                key={section.id}
                section={section}
                categories={data.categories}
              />
            );
          case "industries":
            return <HomeIndustriesSection key={section.id} section={section} />;
          case "manufacturing_qc":
            return (
              <HomeManufacturingQcSection key={section.id} section={section} />
            );
          case "featured_products":
            return (
              <HomeFeaturedProductsSection
                key={section.id}
                section={section}
                products={data.featuredProducts}
              />
            );
          case "gallery_testimonials":
            return (
              <HomeGalleryTestimonialsSection
                key={section.id}
                section={section}
                galleryItems={data.galleryItems}
                testimonials={data.testimonials}
              />
            );
          case "bulk_cta":
            return (
              <HomeBulkCtaSection
                key={section.id}
                section={section}
                whatsappUrl={whatsappUrl}
              />
            );
          default:
            return null;
        }
      })}
    </main>
  );
}
