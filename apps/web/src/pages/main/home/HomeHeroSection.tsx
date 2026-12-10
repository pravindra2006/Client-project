import { ArrowUpRight, LogIn, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import type { HomepageSectionDto } from "@devashish/shared";
import { Button } from "@/components/ui";
import { isAdminRole, type SessionUser } from "@/lib/auth";
import { readSectionArray, readSectionString } from "./section-helpers";

export function HomeHeroSection({
  section,
  sessionUser,
}: {
  section: HomepageSectionDto;
  sessionUser?: SessionUser;
}) {
  const c = section.contentJson ?? {};
  const isAdmin = isAdminRole(sessionUser?.role);
  const subheadline = readSectionString(c, "subheadline");
  const primaryLabel = readSectionString(c, "primary_cta_label");
  const secondaryLabel = readSectionString(c, "secondary_cta_label");

  return (
    <section className="border-b border-border-subtle bg-ivory">
      <div className="section-container py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="eyebrow-label text-champagne">
              {readSectionString(c, "eyebrow") ??
                "Est. 2002 • Palda & Machal, Indore"}
            </p>
            <h1 className="font-serif text-4xl font-semibold leading-[1.1] text-charcoal sm:text-5xl lg:text-[56px]">
              {readSectionString(c, "headline") ?? section.title}
            </h1>
            {subheadline ? (
              <p className="max-w-xl text-base text-muted sm:text-lg leading-relaxed">
                {subheadline}
              </p>
            ) : null}

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
              {primaryLabel ? (
                <Button
                  asChild
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  <Link
                    to={readSectionString(c, "primary_cta_href") ?? "/products"}
                  >
                    {primaryLabel}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
              {secondaryLabel ? (
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  <Link
                    to={
                      readSectionString(c, "secondary_cta_href") ?? "/enquiry"
                    }
                  >
                    {secondaryLabel}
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
                  {isAdmin ? "Open Admin Panel" : "Open Partner Portal"} (
                  {sessionUser.name || sessionUser.email})
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 font-semibold text-charcoal hover:text-champagne hover:underline"
                  >
                    <LogIn
                      className="h-3.5 w-3.5 text-champagne"
                      aria-hidden="true"
                    />
                    Partner Login
                  </Link>
                  <span aria-hidden="true">&bull;</span>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1 font-semibold text-champagne hover:underline"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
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
                src={
                  readSectionString(c, "hero_image") ?? "/images/hero-lab.webp"
                }
                alt="Devashish Perfumery House industrial compounding studio, Indore"
                width={1280}
                height={720}
                className="aspect-[16/10] w-full object-cover"
              />
              <figcaption className="flex items-center justify-between border-t border-border-subtle bg-surface px-4 py-2.5 text-xs text-muted">
                <span>
                  {readSectionString(c, "hero_caption") ??
                    "Indore Compounding Atelier — Perfumes, Attars & Industrial Bases"}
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
}

export function HomeCompanyIntroSection({
  section,
}: {
  section: HomepageSectionDto;
}) {
  const c = section.contentJson ?? {};
  const eyebrow = readSectionString(c, "eyebrow");
  const body = readSectionString(c, "body");
  const metrics = readSectionArray(c, "metrics");

  return (
    <section className="border-b border-border-subtle bg-surface">
      <div className="section-container py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7 space-y-4">
            {eyebrow ? (
              <p className="eyebrow-label text-champagne">{eyebrow}</p>
            ) : null}
            <h2 className="font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
              {readSectionString(c, "headline") ?? section.title}
            </h2>
            {body ? (
              <p className="max-w-2xl text-base text-muted leading-relaxed">
                {body}
              </p>
            ) : null}
          </div>

          <div className="lg:col-span-5 divide-y divide-border-subtle border-y border-border-subtle">
            {metrics.map((m, idx) => {
              const rec = (m && typeof m === "object" ? m : {}) as Record<
                string,
                unknown
              >;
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
}
