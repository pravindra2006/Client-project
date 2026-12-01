import * as React from "react";
import {
  ArrowUpRight,
  Database,
  LogIn,
  MessageCircle,
  UserPlus,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  buildWhatsAppLink,
  type CategoryDto,
  type CompanyIdentitySettings,
  type GalleryItemDto,
  type HomepageSectionDto,
  type ProductDto,
  type TestimonialDto,
} from "@devashish/shared";
import { BankDetailsCard } from "@/components/main/bank-details-card";
import { ProductB2BCard } from "@/components/main/product-card";
import {
  Button,
  CardSkeletonGrid,
  EmptyState,
  ErrorState,
  Skeleton,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

interface HomeCmsResponse {
  configured: boolean;
  identity: CompanyIdentitySettings;
  categories: CategoryDto[];
  sections: HomepageSectionDto[];
  featuredProducts: ProductDto[];
  galleryItems: GalleryItemDto[];
  testimonials: TestimonialDto[];
}

const QC_STAGE_NOTES: Record<number, string> = {
  1: "Botanicals, essential isolates, and DEP solvents sourced directly from vetted origin distillers.",
  2: "Calibrated batch compounding inside dedicated stainless bays at our Palda & Machal plants.",
  3: "Stick burn-throw trials, pH stability checks for soaps, and master-sample retention matching.",
  4: "Sealed 5 Kg, 25 Kg HDPE drums & 200 Kg GI barrels dispatched pan-India against advance booking.",
};

export function HomePage() {
  const { data: session } = authClient.useSession();
  const sessionUser = session?.user as
    | { name?: string | null; email?: string | null; role?: string | null }
    | undefined;
  const isAdmin =
    sessionUser?.role === "admin" || sessionUser?.role === "super_admin";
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
        <Skeleton className="h-[460px] w-full rounded-none" />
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
              ? "Homepage sections are empty"
              : "Database configuration pending"
          }
          description="Configure Neon DATABASE_URL and manage dynamic sections in /admin/cms."
          action={
            <Button asChild variant="primary" size="sm">
              <Link to="/admin/login">Open Admin CMS</Link>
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
                className="border-b border-border-subtle bg-ivory"
              >
                <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                  <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-6 space-y-6">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
                        {str("eyebrow") ?? "Est. 2002 • Palda & Machal, Indore"}
                      </p>
                      <h1 className="font-serif text-4xl font-semibold leading-[1.1] text-charcoal sm:text-5xl lg:text-[56px]">
                        {str("headline") ?? section.title}
                      </h1>
                      {str("subheadline") ? (
                        <p className="max-w-xl text-base text-muted sm:text-lg leading-relaxed">
                          {str("subheadline")}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap gap-3 pt-1">
                        {str("primary_cta_label") ? (
                          <Button asChild variant="primary" size="lg">
                            <Link to={str("primary_cta_href") ?? "/products"}>
                              {str("primary_cta_label")}
                              <ArrowUpRight className="h-4 w-4" />
                            </Link>
                          </Button>
                        ) : null}
                        {str("secondary_cta_label") ? (
                          <Button asChild variant="outline" size="lg">
                            <Link to={str("secondary_cta_href") ?? "/enquiry"}>
                              {str("secondary_cta_label")}
                            </Link>
                          </Button>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                        <span className="font-medium text-charcoal">
                          B2B Trade Account:
                        </span>
                        {sessionUser ? (
                          <Link
                            to={isAdmin ? "/admin" : "/consultancy/dashboard"}
                            className="inline-flex items-center gap-1.5 font-semibold text-champagne hover:underline"
                          >
                            {isAdmin
                              ? "Open Admin Panel"
                              : "Open Partner Portal"}{" "}
                            ({sessionUser.name || sessionUser.email})
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <>
                            <Link
                              to="/login"
                              className="inline-flex items-center gap-1 font-semibold text-charcoal hover:text-champagne hover:underline"
                            >
                              <LogIn className="h-3.5 w-3.5 text-champagne" />
                              Partner Login
                            </Link>
                            <span aria-hidden="true">&bull;</span>
                            <Link
                              to="/register"
                              className="inline-flex items-center gap-1 font-semibold text-champagne hover:underline"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Create Business Account (Sign Up)
                            </Link>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-4 border-t border-border-subtle pt-6">
                        <div>
                          <p className="font-serif text-2xl font-semibold text-charcoal">
                            2002
                          </p>
                          <p className="text-xs text-muted">Established</p>
                        </div>
                        <div>
                          <p className="font-serif text-2xl font-semibold text-charcoal">
                            107+
                          </p>
                          <p className="text-xs text-muted">Rate-Listed Oils</p>
                        </div>
                        <div>
                          <p className="font-serif text-2xl font-semibold text-charcoal">
                            5 Kg
                          </p>
                          <p className="text-xs text-muted">Minimum Order</p>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-6">
                      <figure className="overflow-hidden rounded-lg border border-border-subtle bg-surface shadow-sm">
                        <img
                          src="/images/hero-lab.webp"
                          alt="Devashish Perfumery House industrial compounding studio, Indore"
                          width={1280}
                          height={720}
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <figcaption className="flex items-center justify-between border-t border-border-subtle bg-surface px-4 py-2.5 text-xs text-muted">
                          <span>
                            Indore Compounding Atelier — Perfumes, Attars &amp;
                            Industrial Bases
                          </span>
                          <Link
                            to="/products?view=ratelist"
                            className="font-semibold text-champagne hover:underline shrink-0 ml-3"
                          >
                            View Rate Sheet &rarr;
                          </Link>
                        </figcaption>
                      </figure>
                    </div>
                  </div>
                </div>
              </section>
            );

          case "company_intro":
            return (
              <section
                key={section.id}
                className="border-b border-border-subtle bg-surface"
              >
                <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
                    <div className="lg:col-span-7 space-y-4">
                      {str("eyebrow") ? (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
                          {str("eyebrow")}
                        </p>
                      ) : null}
                      <h2 className="font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
                        {str("headline") ?? section.title}
                      </h2>
                      {str("body") ? (
                        <p className="max-w-2xl text-base text-muted leading-relaxed">
                          {str("body")}
                        </p>
                      ) : null}
                    </div>

                    <div className="lg:col-span-5 divide-y divide-border-subtle border-y border-border-subtle">
                      {arr("metrics").map((m, idx) => {
                        const rec = (
                          m && typeof m === "object" ? m : {}
                        ) as Record<string, unknown>;
                        return (
                          <div
                            key={idx}
                            className="flex items-baseline justify-between py-4"
                          >
                            <span className="text-xs font-medium uppercase tracking-wider text-muted">
                              {typeof rec.label === "string" ? rec.label : ""}
                            </span>
                            <span className="font-serif text-2xl font-semibold text-charcoal">
                              {typeof rec.value === "string" ? rec.value : "-"}
                            </span>
                          </div>
                        );
                      })}
                      <div className="flex items-baseline justify-between py-4">
                        <span className="text-xs font-medium uppercase tracking-wider text-muted">
                          Manufacturing Plants
                        </span>
                        <span className="text-sm font-semibold text-charcoal">
                          Palda &amp; Machal, Indore
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );

          case "categories":
            return (
              <section
                key={section.id}
                className="border-b border-border-subtle bg-ivory py-16"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
                  <div className="flex items-end justify-between border-b border-border-subtle pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
                        Product Collections
                      </p>
                      <h2 className="font-serif text-3xl font-semibold text-charcoal mt-1">
                        {str("headline") ?? section.title}
                      </h2>
                    </div>
                    <Link
                      to="/products"
                      className="text-sm font-semibold text-champagne hover:underline"
                    >
                      All 107 Formulations &rarr;
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {data.categories
                      .filter((cat) => !cat.parentId)
                      .map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/products?category=${encodeURIComponent(cat.slug)}`}
                          className="group card-hover-lift overflow-hidden rounded-lg border border-border-subtle bg-surface"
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

          case "industries":
            return (
              <section
                key={section.id}
                className="border-b border-border-subtle bg-surface py-16"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
                    <div className="lg:col-span-5 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
                        Industrial Applications
                      </p>
                      <h2 className="font-serif text-3xl font-semibold text-charcoal">
                        {str("headline") ?? section.title}
                      </h2>
                      <p className="text-sm text-muted leading-relaxed">
                        Every base substrate reacts differently to heat, high pH
                        alkali, and water dilution. Select an industry to filter
                        tested compounds calibrated for your line.
                      </p>
                    </div>
                    <div className="lg:col-span-7 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                      {arr("items").map((item, idx) => {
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
                            <ArrowUpRight className="h-4 w-4 text-muted opacity-0 transition-all group-hover:opacity-100 group-hover:text-champagne" />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );

          case "manufacturing_qc":
            return (
              <section
                key={section.id}
                className="border-b border-border-subtle bg-champagne-soft/35 py-16"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
                  <div className="max-w-2xl space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
                      Production Discipline
                    </p>
                    <h2 className="font-serif text-3xl font-semibold text-charcoal">
                      {str("headline") ?? section.title}
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
                    {arr("steps").map((raw, idx) => {
                      const s = (
                        raw && typeof raw === "object" ? raw : {}
                      ) as Record<string, unknown>;
                      const num = typeof s.step === "number" ? s.step : idx + 1;
                      return (
                        <div
                          key={idx}
                          className="border-t-2 border-champagne pt-5 space-y-2"
                        >
                          <p className="font-mono text-xs font-semibold text-champagne">
                            STAGE 0{num}
                          </p>
                          <h3 className="font-serif text-xl font-semibold text-charcoal">
                            {typeof s.title === "string"
                              ? s.title
                              : `Stage ${idx + 1}`}
                          </h3>
                          <p className="text-xs text-muted leading-relaxed">
                            {QC_STAGE_NOTES[num] ??
                              "Standardized quality check prior to bulk dispatch."}
                          </p>
                        </div>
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
                className="border-b border-border-subtle bg-surface py-16"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
                  <div className="flex items-end justify-between border-b border-border-subtle pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
                        Wholesale Selection
                      </p>
                      <h2 className="font-serif text-3xl font-semibold text-charcoal mt-1">
                        {str("headline") ?? section.title}
                      </h2>
                    </div>
                    <Link
                      to="/products?view=ratelist"
                      className="text-sm font-semibold text-champagne hover:underline"
                    >
                      Open 107-Item Rate Sheet &rarr;
                    </Link>
                  </div>
                  {data.featuredProducts.length === 0 ? (
                    <EmptyState
                      title="No featured formulations published yet"
                      description="Publish featured B2B products in /admin/products."
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                      {data.featuredProducts.map((p) => (
                        <ProductB2BCard key={p.id} product={p} />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );

          case "gallery_testimonials":
            return (
              <section key={section.id} className="bg-ivory py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
                  <div className="space-y-2 border-b border-border-subtle pb-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
                      Indore Facilities &amp; Trade Trust
                    </p>
                    <h2 className="font-serif text-3xl font-semibold text-charcoal">
                      {str("headline") ?? section.title}
                    </h2>
                  </div>

                  {data.galleryItems.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                      {data.galleryItems.slice(0, 3).map((g) => (
                        <figure
                          key={g.id}
                          className="group overflow-hidden rounded-lg border border-border-subtle bg-surface"
                        >
                          <img
                            src={g.mediaUrl}
                            alt={g.altText}
                            loading="lazy"
                            decoding="async"
                            className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <figcaption className="p-4">
                            <p className="font-serif text-lg font-semibold text-charcoal">
                              {g.title}
                            </p>
                            {g.caption ? (
                              <p className="text-xs text-muted mt-0.5">
                                {g.caption}
                              </p>
                            ) : null}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  ) : null}

                  {data.testimonials.length > 0 ? (
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-3 pt-2">
                      {data.testimonials.map((t) => (
                        <blockquote
                          key={t.id}
                          className="border-l-2 border-champagne pl-5 space-y-2"
                        >
                          <p className="text-sm text-charcoal leading-relaxed">
                            &ldquo;{t.quote}&rdquo;
                          </p>
                          <footer className="text-xs text-muted">
                            <strong className="text-charcoal">
                              {t.clientName}
                            </strong>
                            {t.companyName ? ` — ${t.companyName}` : ""}
                            {t.location ? ` (${t.location})` : ""}
                          </footer>
                        </blockquote>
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
                className="border-t border-border-subtle bg-charcoal text-surface py-14"
              >
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-1.5 max-w-xl">
                    <h2 className="font-serif text-3xl font-semibold text-surface">
                      {str("headline") ?? section.title}
                    </h2>
                    <p className="text-sm text-surface/75">
                      Request trial sample kits or book wholesale drum volume
                      directly with our Indore compounding desk.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 shrink-0">
                    <Button asChild variant="primary" size="lg">
                      <Link to={str("cta_href") ?? "/enquiry"}>
                        {str("cta_label") ?? "Submit Bulk Enquiry"}
                      </Link>
                    </Button>
                    {whatsappUrl ? (
                      <Button
                        asChild
                        variant="outline"
                        size="lg"
                        className="border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-charcoal"
                      >
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-4 w-4" />
                          WhatsApp Desk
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
