import * as React from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LogIn,
  UserPlus,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { GalleryItemDto, HomepageSectionDto } from "@devashish/shared";
import { Button } from "@/components/ui";
import { isAdminRole, type SessionUser } from "@/lib/auth";
import { readSectionArray, readSectionString } from "./section-helpers";

interface HeroSlide {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
}

const AUTOPLAY_MS = 5500;

function buildHeroSlides(
  c: Record<string, unknown>,
  galleryItems: GalleryItemDto[],
): HeroSlide[] {
  const slides: HeroSlide[] = [];
  const seen = new Set<string>();
  const push = (slide: HeroSlide) => {
    if (!slide.src || seen.has(slide.src)) return;
    seen.add(slide.src);
    slides.push(slide);
  };

  // Optional CMS-managed slides: content.slides = [{ image, title, caption }]
  for (const raw of readSectionArray(c, "slides")) {
    if (!raw || typeof raw !== "object") continue;
    const rec = raw as Record<string, unknown>;
    const src = typeof rec.image === "string" ? rec.image : "";
    const title = typeof rec.title === "string" ? rec.title : undefined;
    push({
      src,
      alt: title ?? "Devashish Perfumery House",
      title,
      caption: typeof rec.caption === "string" ? rec.caption : undefined,
    });
  }

  push({
    src: readSectionString(c, "hero_image") ?? "/images/hero-lab.webp",
    alt: "Devashish Perfumery House compounding studio, Indore",
    title:
      readSectionString(c, "hero_caption") ??
      "Indore Compounding Atelier — Perfumes, Attars & Industrial Bases",
  });

  for (const g of galleryItems) {
    if (g.mediaType !== "image" || !g.isVisible) continue;
    push({
      src: g.mediaUrl,
      alt: g.altText || g.title,
      title: g.title,
      caption: g.caption ?? undefined,
    });
  }

  return slides;
}

function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const touchStartX = React.useRef<number | null>(null);
  const count = slides.length;

  const go = React.useCallback(
    (next: number) => setIndex(((next % count) + count) % count),
    [count],
  );

  React.useEffect(() => {
    if (count < 2 || paused) return;
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % count),
      AUTOPLAY_MS,
    );
    return () => window.clearInterval(id);
  }, [count, paused]);

  const current = slides[index];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Devashish Perfumery House highlights"
      className="relative w-full h-[calc(100svh-4.5rem)] sm:h-[calc(100svh-6.5rem)] min-h-[22rem] overflow-hidden bg-charcoal"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        const end = e.changedTouches[0]?.clientX;
        touchStartX.current = null;
        if (start == null || end == null) return;
        const dx = end - start;
        if (Math.abs(dx) > 40) go(dx < 0 ? index + 1 : index - 1);
      }}
    >
      {slides.map((slide, i) => (
        <img
          key={slide.src}
          src={slide.src}
          alt={i === index ? slide.alt : ""}
          aria-hidden={i !== index}
          loading={i === 0 ? "eager" : "lazy"}
          fetchPriority={i === 0 ? "high" : "auto"}
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-charcoal/85 via-charcoal/35 to-transparent"
      />

      {current?.title ? (
        <div
          aria-live={paused ? "polite" : "off"}
          className="absolute inset-x-0 bottom-14 sm:bottom-16"
        >
          <div className="section-container">
            <p className="max-w-2xl text-lg font-semibold text-surface drop-shadow sm:text-2xl">
              {current.title}
            </p>
            {current.caption ? (
              <p className="mt-1 max-w-2xl text-sm text-surface/80 sm:text-base">
                {current.caption}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {count > 1 ? (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/15 text-surface backdrop-blur-sm transition-colors hover:bg-surface/30 sm:inline-flex cursor-pointer"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/15 text-surface backdrop-blur-sm transition-colors hover:bg-surface/30 sm:inline-flex cursor-pointer"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>

          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-1">
            {slides.map((slide, i) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1} of ${count}`}
                aria-current={i === index}
                className="group inline-flex h-6 items-center px-1 cursor-pointer"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    i === index
                      ? "w-7 bg-champagne-soft"
                      : "w-2.5 bg-surface/50 group-hover:bg-surface/80"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

export function HomeHeroSection({
  section,
  sessionUser,
  galleryItems = [],
}: {
  section: HomepageSectionDto;
  sessionUser?: SessionUser;
  galleryItems?: GalleryItemDto[];
}) {
  const c = section.contentJson ?? {};
  const isAdmin = isAdminRole(sessionUser?.role);
  const subheadline = readSectionString(c, "subheadline");
  const primaryLabel = readSectionString(c, "primary_cta_label");
  const secondaryLabel = readSectionString(c, "secondary_cta_label");
  const slides = React.useMemo(
    () => buildHeroSlides(c, galleryItems),
    [c, galleryItems],
  );

  return (
    <>
      <HeroCarousel slides={slides} />

      <section className="border-b border-border-subtle bg-ivory">
        <div className="section-container py-12 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7 space-y-6">
              <p className="eyebrow-label text-champagne">
                {readSectionString(c, "eyebrow") ?? "Est. 2002 • Indore (M.P.)"}
              </p>
              <h1 className="text-3xl font-bold leading-tight text-charcoal sm:text-4xl lg:text-5xl">
                {readSectionString(c, "headline") ?? section.title}
              </h1>
              {subheadline ? (
                <p className="max-w-2xl text-base text-muted sm:text-lg leading-relaxed">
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
                      to={
                        readSectionString(c, "primary_cta_href") ?? "/products"
                      }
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
            </div>

            <div className="lg:col-span-5 grid grid-cols-3 gap-4 border-t border-border-subtle pt-6 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0">
              <div>
                <p className="text-2xl font-semibold text-charcoal sm:text-3xl tabular-nums">
                  2002
                </p>
                <p className="text-xs text-muted">Established</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-charcoal sm:text-3xl tabular-nums">
                  107+
                </p>
                <p className="text-xs text-muted">Rate-Listed Oils</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-charcoal sm:text-3xl tabular-nums">
                  5 Kg
                </p>
                <p className="text-xs text-muted">Minimum Order</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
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
            <h2 className="text-3xl font-semibold text-charcoal sm:text-4xl">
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
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    {typeof rec.label === "string" ? rec.label : ""}
                  </span>
                  <span className="text-2xl font-semibold text-charcoal">
                    {typeof rec.value === "string" ? rec.value : "-"}
                  </span>
                </div>
              );
            })}
            <div className="flex items-baseline justify-between py-4">
              <span className="text-xs font-medium uppercase tracking-wide text-muted">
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
