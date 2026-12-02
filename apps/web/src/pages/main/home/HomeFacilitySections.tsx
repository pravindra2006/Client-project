import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import type {
  CompanyIdentitySettings,
  GalleryItemDto,
  HomepageSectionDto,
  TestimonialDto,
} from "@devashish/shared";
import { BankDetailsCard } from "@/components/main";
import { Button, SectionHeader } from "@/components/ui";
import { readSectionArray, readSectionString } from "./section-helpers";

const QC_STAGE_NOTES: Record<number, string> = {
  1: "Botanicals, essential isolates, and DEP solvents sourced directly from vetted origin distillers.",
  2: "Calibrated batch compounding inside dedicated stainless bays at our Palda & Machal plants.",
  3: "Stick burn-throw trials, pH stability checks for soaps, and master-sample retention matching.",
  4: "Sealed 5 Kg, 25 Kg HDPE drums & 200 Kg GI barrels dispatched pan-India against advance booking.",
};

export function HomeManufacturingQcSection({
  section,
}: {
  section: HomepageSectionDto;
}) {
  const c = section.contentJson ?? {};
  const steps = readSectionArray(c, "steps");

  return (
    <section className="border-b border-border-subtle bg-champagne-soft/35 py-16">
      <div className="section-container space-y-10">
        <SectionHeader
          eyebrow="Production Discipline"
          title={readSectionString(c, "headline") ?? section.title}
        />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((raw, idx) => {
            const s = (raw && typeof raw === "object" ? raw : {}) as Record<
              string,
              unknown
            >;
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
                  {typeof s.title === "string" ? s.title : `Stage ${idx + 1}`}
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
}

export function HomeGalleryTestimonialsSection({
  section,
  galleryItems,
  testimonials,
  identity,
}: {
  section: HomepageSectionDto;
  galleryItems: GalleryItemDto[];
  testimonials: TestimonialDto[];
  identity: CompanyIdentitySettings;
}) {
  const c = section.contentJson ?? {};
  return (
    <section className="bg-ivory py-16">
      <div className="section-container space-y-12">
        <SectionHeader
          eyebrow="Indore Facilities & Trade Trust"
          title={readSectionString(c, "headline") ?? section.title}
          className="border-b border-border-subtle pb-4"
        />

        {galleryItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {galleryItems.slice(0, 3).map((g) => (
              <figure key={g.id} className="group overflow-hidden surface-card">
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
                    <p className="text-xs text-muted mt-0.5">{g.caption}</p>
                  ) : null}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}

        {testimonials.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 pt-2">
            {testimonials.map((t) => (
              <blockquote
                key={t.id}
                className="border-l-2 border-champagne pl-5 space-y-2"
              >
                <p className="text-sm text-charcoal leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="text-xs text-muted">
                  <strong className="text-charcoal">{t.clientName}</strong>
                  {t.companyName ? ` — ${t.companyName}` : ""}
                  {t.location ? ` (${t.location})` : ""}
                </footer>
              </blockquote>
            ))}
          </div>
        ) : null}

        <div className="pt-4">
          <BankDetailsCard identity={identity} />
        </div>
      </div>
    </section>
  );
}

export function HomeBulkCtaSection({
  section,
  whatsappUrl,
}: {
  section: HomepageSectionDto;
  whatsappUrl: string | null;
}) {
  const c = section.contentJson ?? {};
  return (
    <section className="border-t border-border-subtle bg-charcoal text-surface py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5 max-w-xl">
          <h2 className="font-serif text-3xl font-semibold text-surface">
            {readSectionString(c, "headline") ?? section.title}
          </h2>
          <p className="text-sm text-surface/75">
            Request trial sample kits or book wholesale drum volume directly
            with our Indore compounding desk.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Button asChild variant="primary" size="lg">
            <Link to={readSectionString(c, "cta_href") ?? "/enquiry"}>
              {readSectionString(c, "cta_label") ?? "Submit Bulk Enquiry"}
            </Link>
          </Button>
          {whatsappUrl ? (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-charcoal"
            >
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp Desk
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
