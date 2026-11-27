import * as React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Factory,
  MessageCircle,
  Star,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type CategoryDto,
  type CompanyIdentitySettings,
  type GalleryItemDto,
  type HomepageSectionDto,
  type ProductDto,
  type TestimonialDto,
} from "@devashish/shared";
import { ProductB2BCard } from "@/components/main/product-card";
import { BankDetailsCard } from "@/components/main/bank-details-card";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  ErrorState,
  Skeleton,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";

interface HomeCmsResponse {
  configured: boolean;
  identity: CompanyIdentitySettings;
  categories: CategoryDto[];
  sections: HomepageSectionDto[];
  featuredProducts: ProductDto[];
  galleryItems: GalleryItemDto[];
  testimonials: TestimonialDto[];
}

export function HomePage() {
  const [data, setData] = React.useState<HomeCmsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadHome = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<HomeCmsResponse>("/api/cms/home");
      setData(res.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load homepage CMS.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadHome();
  }, [loadHome]);

  if (loading) {
    return (
      <div className="space-y-10 pb-16">
        <Skeleton className="h-[520px] w-full rounded-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
          onRetry={loadHome}
        />
      </main>
    );
  }

  if (!data || !data.configured || data.sections.length === 0) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={<Database className="h-6 w-6" aria-hidden="true" />}
          title={
            data?.configured
              ? "Homepage CMS sections are empty"
              : "Neon PostgreSQL & Worker CMS connection pending"
          }
          description={
            data?.configured
              ? "Configure homepage sections in /admin/cms to render the dynamic B2B storefront."
              : "Configure Neon DATABASE_URL in apps/api/.dev.vars, run Prisma migrations + seed, and all dynamic B2B sections will render from PostgreSQL."
          }
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="primary" size="sm">
                <Link to="/admin/login">Open Admin CMS</Link>
              </Button>
              <Button asChild variant="consultancy" size="sm">
                <Link to="/consultancy">Consultancy Portal</Link>
              </Button>
            </div>
          }
        />
      </main>
    );
  }

  const whatsappUrl = buildWhatsAppLink(data.identity.whatsapp);

  return (
    <main>
      {data.sections.map((section) => {
        const c = section.contentJson ?? {};
        const str = (k: string) =>
          typeof c[k] === "string" && (c[k] as string).trim()
            ? (c[k] as string)
            : undefined;
        const arr = (k: string) =>
          Array.isArray(c[k]) ? (c[k] as unknown[]) : [];

        switch (section.sectionKey) {
          case "hero":
            return (
              <section
                key={section.id}
                className="relative overflow-hidden border-b border-border-subtle bg-charcoal text-surface py-16 lg:py-24"
              >
                <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-7 space-y-6">
                      {str("eyebrow") ? (
                        <Badge variant="champagne">{str("eyebrow")}</Badge>
                      ) : null}
                      <h1 className="font-serif text-4xl font-semibold leading-tight text-surface sm:text-5xl lg:text-6xl">
                        {str("headline") ?? section.title}
                      </h1>
                      {str("subheadline") ? (
                        <p className="max-w-2xl text-base text-surface/85 sm:text-lg leading-relaxed">
                          {str("subheadline")}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap gap-4 pt-2">
                        {str("primary_cta_label") ? (
                          <Button asChild variant="primary" size="lg">
                            <Link to={str("primary_cta_href") ?? "/products"}>
                              {str("primary_cta_label")}
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </Button>
                        ) : null}
                        {str("secondary_cta_label") ? (
                          <Button
                            asChild
                            variant="outline"
                            size="lg"
                            className="border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-charcoal"
                          >
                            <Link to={str("secondary_cta_href") ?? "/enquiry"}>
                              {str("secondary_cta_label")}
                            </Link>
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <div className="card-hover-lift rounded-2xl border border-champagne/40 bg-surface/5 p-7 backdrop-blur-xs space-y-5">
                        <div className="flex items-center justify-between border-b border-surface/15 pb-3">
                          <span className="text-xs font-semibold uppercase tracking-widest text-champagne-soft">
                            Direct B2B Supply
                          </span>
                          <Badge variant="champagne">MOQ 5 Kg</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-surface/65">
                              Rate-Listed Scents
                            </p>
                            <p className="font-serif text-3xl font-semibold text-surface">
                              107+
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-surface/65">
                              Starting From
                            </p>
                            <p className="font-serif text-3xl font-semibold text-champagne-soft">
                              ₹650/Kg
                            </p>
                          </div>
                        </div>
                        <div className="rounded-lg border border-surface/15 bg-charcoal/60 p-4 space-y-1 text-xs">
                          <p className="text-champagne-soft font-semibold">
                            {data.identity.bank_name ??
                              "HDFC Bank Ltd, Annpurna Road, Indore"}
                          </p>
                          <p className="font-mono text-surface">
                            A/C{" "}
                            {data.identity.bank_account_number ??
                              "17717610000257"}{" "}
                            &bull; {data.identity.bank_ifsc ?? "HDFC0001771"}
                          </p>
                          <p className="text-surface/75">
                            UPI / PhonePe:{" "}
                            {data.identity.upi_number ?? "98275-08826"}
                          </p>
                        </div>
                        <Link
                          to="/products?view=ratelist"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-champagne-soft hover:underline"
                        >
                          Open Complete 107-Item Rate List &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );

          case "company_intro":
            return (
              <section
                key={section.id}
                className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
              >
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center">
                  <div className="space-y-4">
                    {str("eyebrow") ? (
                      <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
                        {str("eyebrow")}
                      </p>
                    ) : null}
                    <h2 className="font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
                      {str("headline") ?? section.title}
                    </h2>
                    {str("body") ? (
                      <p className="text-muted">{str("body")}</p>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {arr("metrics").map((m, idx) => {
                      const rec = (
                        m && typeof m === "object" ? m : {}
                      ) as Record<string, unknown>;
                      return (
                        <Card key={idx} className="bg-champagne-soft/60">
                          <CardContent className="p-5 space-y-1">
                            <p className="font-serif text-2xl font-semibold text-champagne">
                              {typeof rec.value === "string" ? rec.value : "-"}
                            </p>
                            <p className="text-xs font-medium uppercase tracking-wider text-charcoal">
                              {typeof rec.label === "string" ? rec.label : ""}
                            </p>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </section>
            );

          case "categories":
            return (
              <section
                key={section.id}
                className="border-y border-border-subtle bg-surface py-16"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
                  <div className="flex items-end justify-between">
                    <h2 className="font-serif text-3xl font-semibold">
                      {str("headline") ?? section.title}
                    </h2>
                    <Link
                      to="/products"
                      className="text-sm font-semibold text-champagne hover:underline"
                    >
                      Explore All &rarr;
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {data.categories
                      .filter((cat) => !cat.parentId)
                      .map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/products?category=${encodeURIComponent(cat.slug)}`}
                          className="group card-hover-lift overflow-hidden rounded-lg border border-border-subtle bg-ivory"
                        >
                          {cat.imageUrl ? (
                            <div className="aspect-[16/9] w-full overflow-hidden bg-champagne-soft">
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
                            <h3 className="font-serif text-xl font-semibold transition-colors group-hover:text-champagne">
                              {cat.name}
                            </h3>
                            {cat.description ? (
                              <p className="mt-2 text-sm text-muted line-clamp-2">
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

          case "industries":
            return (
              <section
                key={section.id}
                className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8"
              >
                <h2 className="font-serif text-3xl font-semibold">
                  {str("headline") ?? section.title}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {arr("items").map((item, idx) => {
                    const label = typeof item === "string" ? item : "";
                    if (!label) return null;
                    return (
                      <Link
                        key={idx}
                        to={`/products?industry=${encodeURIComponent(label)}`}
                        className="card-hover-lift flex items-center gap-3 rounded-lg border border-border-subtle bg-surface p-4"
                      >
                        <CheckCircle2 className="h-5 w-5 text-champagne shrink-0" />
                        <span className="text-sm font-semibold">{label}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );

          case "manufacturing_qc":
            return (
              <section
                key={section.id}
                className="border-y border-border-subtle bg-champagne-soft/50 py-16"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
                  <div className="flex items-center gap-2.5">
                    <Factory className="h-6 w-6 text-champagne" />
                    <h2 className="font-serif text-3xl font-semibold">
                      {str("headline") ?? section.title}
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {arr("steps").map((raw, idx) => {
                      const s = (
                        raw && typeof raw === "object" ? raw : {}
                      ) as Record<string, unknown>;
                      return (
                        <Card key={idx} className="card-hover-lift">
                          <CardContent className="p-6 space-y-2">
                            <span className="font-mono text-xs font-semibold text-champagne">
                              STAGE 0
                              {typeof s.step === "number" ? s.step : idx + 1}
                            </span>
                            <h3 className="font-serif text-xl font-semibold">
                              {typeof s.title === "string"
                                ? s.title
                                : `Stage ${idx + 1}`}
                            </h3>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </section>
            );

          case "featured_products":
            return (
              <section
                key={section.id}
                className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8"
              >
                <div className="flex items-end justify-between">
                  <h2 className="font-serif text-3xl font-semibold">
                    {str("headline") ?? section.title}
                  </h2>
                  <Link
                    to="/products"
                    className="text-sm font-semibold text-champagne hover:underline"
                  >
                    View Full Catalogue &rarr;
                  </Link>
                </div>
                {data.featuredProducts.length === 0 ? (
                  <EmptyState
                    title="No featured formulations published yet"
                    description="Publish featured B2B products in /admin/products."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {data.featuredProducts.map((p) => (
                      <ProductB2BCard key={p.id} product={p} />
                    ))}
                  </div>
                )}
              </section>
            );

          case "gallery_testimonials":
            return (
              <section
                key={section.id}
                className="border-t border-border-subtle bg-surface py-16"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
                  <h2 className="font-serif text-3xl font-semibold">
                    {str("headline") ?? section.title}
                  </h2>
                  {data.testimonials.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                      {data.testimonials.map((t) => (
                        <Card key={t.id} className="card-hover-lift bg-ivory">
                          <CardContent className="p-6 space-y-3">
                            <div className="flex gap-1 text-champagne">
                              {Array.from({ length: t.rating }).map(
                                (_, idx) => (
                                  <Star
                                    key={idx}
                                    className="h-4 w-4 fill-champagne"
                                  />
                                ),
                              )}
                            </div>
                            <p className="text-sm">&ldquo;{t.quote}&rdquo;</p>
                            <p className="text-xs font-semibold text-muted">
                              {t.clientName}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : null}
                  <div className="pt-4">
                    <BankDetailsCard identity={data.identity} />
                  </div>
                </div>
              </section>
            );

          case "bulk_cta":
            return (
              <section
                key={section.id}
                className="bg-champagne-soft py-14 border-t border-border-subtle"
              >
                <div className="mx-auto max-w-4xl px-4 text-center space-y-5">
                  <h2 className="font-serif text-3xl font-semibold">
                    {str("headline") ?? section.title}
                  </h2>
                  <div className="flex flex-wrap justify-center gap-4">
                    <Button asChild variant="primary" size="lg">
                      <Link to={str("cta_href") ?? "/enquiry"}>
                        {str("cta_label") ?? "Submit Bulk Enquiry"}
                      </Link>
                    </Button>
                    {whatsappUrl ? (
                      <Button asChild variant="outline" size="lg">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-4 w-4" />
                          WhatsApp B2B Desk
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </main>
  );
}
