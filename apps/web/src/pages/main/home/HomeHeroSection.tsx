import * as React from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { GalleryItemDto, HomepageSectionDto } from "@devashish/shared";
import { Button } from "@/components/ui";
import { isAdminRole, type SessionUser } from "@/lib/auth";
import {
  readSectionArray,
  readSectionString,
  resolveHeroTrustStrip,
} from "./section-helpers";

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
    const src = slide.src.trim();
    if (!src || seen.has(src)) return;
    seen.add(src);
    slides.push({ ...slide, src });
  };

  push({
    src: readSectionString(c, "hero_image") ?? "/images/hero-lab.webp",
    alt: "Devashish Perfumery House industrial compounding studio, Indore",
    title:
      readSectionString(c, "hero_caption") ??
      "Indore Compounding Atelier — Perfumes, Attars & Industrial Bases",
  });

  // CMS-managed additional slides: content.slides = [{ image, title, caption }]
  let customSlideCount = 0;
  for (const raw of readSectionArray(c, "slides")) {
    if (!raw || typeof raw !== "object") continue;
    const rec = raw as Record<string, unknown>;
    const src = typeof rec.image === "string" ? rec.image.trim() : "";
    if (!src) continue;
    const title =
      typeof rec.title === "string" && rec.title.trim()
        ? rec.title.trim()
        : undefined;
    const caption =
      typeof rec.caption === "string" && rec.caption.trim()
        ? rec.caption.trim()
        : undefined;
    push({
      src,
      alt: title ?? "Devashish Perfumery House",
      title,
      caption,
    });
    customSlideCount += 1;
  }

  // Fallback to visible Gallery images when admin has not configured extra slides
  if (customSlideCount === 0) {
    for (const g of galleryItems) {
      if (g.mediaType !== "image" || !g.isVisible) continue;
      push({
        src: g.mediaUrl,
        alt: g.altText || g.title,
        title: g.title,
        caption: g.caption ?? undefined,
      });
    }
  }

  return slides;
}

function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const touchStartX = React.useRef<number | null>(null);
  const count = slides.length;
  const activeIndex = count > 0 ? index % count : 0;

  const go = React.useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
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

  const current = slides[activeIndex];

  return (
    <figure
      aria-roledescription="carousel"
      aria-label="Devashish Perfumery House showcase"
      className="card-glare overflow-hidden rounded-t-xl border border-b-0 border-border-subtle bg-surface shadow-soft"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(activeIndex - 1);
        if (e.key === "ArrowRight") go(activeIndex + 1);
      }}
    >
      <div
        className="group relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-charcoal"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const start = touchStartX.current;
          const end = e.changedTouches[0]?.clientX;
          touchStartX.current = null;
          if (start == null || end == null) return;
          const dx = end - start;
          if (Math.abs(dx) > 40) go(dx < 0 ? activeIndex + 1 : activeIndex - 1);
        }}
      >
        {slides.map((slide, i) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={i === activeIndex ? slide.alt : ""}
            aria-hidden={i !== activeIndex}
            width={1280}
            height={720}
            loading={i === 0 ? "eager" : "lazy"}
            fetchPriority={i === 0 ? "high" : "auto"}
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none ${
              i === activeIndex ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        {count > 1 ? (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-charcoal/50 via-charcoal/15 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 rounded-full bg-charcoal/65 px-2.5 py-0.5 text-[11px] font-medium text-surface tabular-nums backdrop-blur-sm"
            >
              {activeIndex + 1} / {count}
            </span>
            <button
              type="button"
              onClick={() => go(activeIndex - 1)}
              aria-label="Previous slide"
              className="absolute left-2.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-charcoal/55 text-surface backdrop-blur-sm transition-all hover:bg-charcoal/80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(activeIndex + 1)}
              aria-label="Next slide"
              className="absolute right-2.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-charcoal/55 text-surface backdrop-blur-sm transition-all hover:bg-charcoal/80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
              {slides.map((slide, i) => (
                <button
                  key={slide.src}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Go to slide ${i + 1} of ${count}`}
                  aria-current={i === activeIndex}
                  className="group/dot inline-flex h-6 items-center px-1 cursor-pointer"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 shadow-sm ${
                      i === activeIndex
                        ? "w-6 bg-champagne-soft"
                        : "w-2 bg-surface/65 group-hover/dot:bg-surface"
                    }`}
                  />
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <figcaption
        aria-live={paused ? "polite" : "off"}
        className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface px-4 py-3 text-xs text-muted"
      >
        <span className="truncate font-medium text-charcoal/85">
          {current?.title ??
            current?.caption ??
            "Indore Compounding Atelier — Perfumes, Attars & Industrial Bases"}
        </span>
        <Link
          to="/products?view=ratelist"
          className="font-semibold text-champagne hover:underline shrink-0"
        >
          View Rate Sheet &rarr;
        </Link>
      </figcaption>
    </figure>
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
  const c = React.useMemo(
    () => section.contentJson ?? {},
    [section.contentJson],
  );
  const isAdmin = isAdminRole(sessionUser?.role);
  const subheadline = readSectionString(c, "subheadline");
  const primaryLabel = readSectionString(c, "primary_cta_label");
  const secondaryLabel = readSectionString(c, "secondary_cta_label");
  const slides = React.useMemo(
    () => buildHeroSlides(c, galleryItems),
    [c, galleryItems],
  );
  const trustItems = React.useMemo(() => resolveHeroTrustStrip(c), [c]);

  return (
    <section className="border-b border-border-subtle bg-ivory">
      <div className="section-container pt-8 sm:pt-10 lg:pt-12 pb-0">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-end">
          <div className="lg:col-span-6 space-y-5 pb-2 lg:pb-12">
            <p className="inline-flex items-center gap-2 rounded-full border border-champagne/25 bg-champagne-soft/75 px-3 py-1 text-xs font-semibold tracking-wide text-champagne">
              <span
                className="h-1.5 w-1.5 rounded-full bg-champagne"
                aria-hidden="true"
              />
              {readSectionString(c, "eyebrow") ??
                "Est. 2002 • Palda & Machal, Indore"}
            </p>
            <h1 className="text-3xl font-bold leading-[1.12] tracking-tight text-charcoal sm:text-4xl lg:text-[2.75rem]">
              {readSectionString(c, "headline") ?? section.title}
            </h1>
            {subheadline ? (
              <p className="max-w-xl text-base text-muted sm:text-[17px] leading-relaxed">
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

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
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

            <div className="grid grid-cols-3 divide-x divide-border-subtle border-t border-border-subtle pt-5">
              <div className="pr-3">
                <p className="text-2xl font-semibold text-charcoal sm:text-3xl tabular-nums">
                  2002
                </p>
                <p className="text-xs text-muted">Established</p>
              </div>
              <div className="px-3 sm:px-4">
                <p className="text-2xl font-semibold text-charcoal sm:text-3xl tabular-nums">
                  107+
                </p>
                <p className="text-xs text-muted">Rate-Listed Oils</p>
              </div>
              <div className="pl-3 sm:pl-4">
                <p className="text-2xl font-semibold text-charcoal sm:text-3xl tabular-nums">
                  5 Kg
                </p>
                <p className="text-xs text-muted">Minimum Order</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lg:self-end">
            <HeroCarousel slides={slides} />
          </div>
        </div>
      </div>

      {trustItems.length > 0 ? (
        <div
          aria-label="Fragrance quality highlights"
          className="trust-marquee relative overflow-hidden border-t border-champagne/30 bg-charcoal text-surface"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-16 bg-gradient-to-r from-charcoal to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-16 bg-gradient-to-l from-charcoal to-transparent"
          />
          <div className="trust-marquee-track flex w-max items-center py-3">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy === 1}
                className={`${copy === 1 ? "trust-marquee-clone " : ""}flex shrink-0 min-w-[100vw] items-center justify-around gap-8 pr-8 sm:gap-12 sm:pr-12`}
              >
                {trustItems.map((label, i) => (
                  <li
                    key={`${copy}-${i}`}
                    className="inline-flex items-center gap-2 whitespace-nowrap text-xs sm:text-[13px] font-medium tracking-wide text-surface/90"
                  >
                    <Sparkles
                      className="h-3.5 w-3.5 shrink-0 text-champagne-soft"
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ) : null}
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
