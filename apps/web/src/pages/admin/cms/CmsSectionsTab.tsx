import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { HomepageSectionDto } from "@devashish/shared";
import { uploadAdminStorageFile } from "@/api/admin";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  FormField,
  Input,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import { getFriendlyErrorMessage } from "@/lib/utils";
import { resolveHeroTrustStrip } from "@/pages/main/home/section-helpers";
import { DestinationPicker } from "./DestinationPicker";
import { SECTION_DISPLAY_META } from "./cms-presets";

interface MetricRow {
  label: string;
  value: string;
}

interface ProcessStepRow {
  step: number;
  title: string;
}

interface HeroSlideRow {
  image: string;
  title: string;
}

interface SectionDraft {
  title: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  body: string;
  heroImage: string;
  heroCaption: string;
  heroSlides: HeroSlideRow[];
  heroTrustStrip: string[];
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  ctaLabel: string;
  ctaHref: string;
  metrics: MetricRow[];
  items: string[];
  steps: ProcessStepRow[];
}

function str(raw: Record<string, unknown>, key: string): string {
  return typeof raw[key] === "string" ? (raw[key] as string) : "";
}

function buildDraftFromSection(section: HomepageSectionDto): SectionDraft {
  const c = (section.contentJson ?? {}) as Record<string, unknown>;
  const rawMetrics = Array.isArray(c.metrics) ? c.metrics : [];
  const rawItems = Array.isArray(c.items) ? c.items : [];
  const rawSteps = Array.isArray(c.steps) ? c.steps : [];
  const rawSlides = Array.isArray(c.slides) ? c.slides : [];

  return {
    title: section.title,
    eyebrow: str(c, "eyebrow"),
    headline: str(c, "headline") || section.title,
    subheadline: str(c, "subheadline"),
    body: str(c, "body"),
    heroImage: str(c, "hero_image") || "/images/hero-lab.webp",
    heroCaption:
      str(c, "hero_caption") ||
      "Indore Compounding Atelier — Perfumes, Attars & Industrial Bases",
    heroSlides: rawSlides
      .filter((sl): sl is Record<string, unknown> =>
        Boolean(sl && typeof sl === "object"),
      )
      .map((sl) => ({
        image: typeof sl.image === "string" ? sl.image : "",
        title: typeof sl.title === "string" ? sl.title : "",
      }))
      .filter((sl) => sl.image.trim().length > 0),
    heroTrustStrip: resolveHeroTrustStrip(c),
    primaryCtaLabel: str(c, "primary_cta_label"),
    primaryCtaHref: str(c, "primary_cta_href") || "/products",
    secondaryCtaLabel: str(c, "secondary_cta_label"),
    secondaryCtaHref: str(c, "secondary_cta_href") || "/enquiry",
    ctaLabel: str(c, "cta_label"),
    ctaHref: str(c, "cta_href") || "/enquiry",
    metrics: rawMetrics
      .filter((m): m is Record<string, unknown> =>
        Boolean(m && typeof m === "object"),
      )
      .map((m) => ({
        label: typeof m.label === "string" ? m.label : "",
        value: typeof m.value === "string" ? m.value : "",
      })),
    items: rawItems.filter((item): item is string => typeof item === "string"),
    steps: rawSteps
      .filter((st): st is Record<string, unknown> =>
        Boolean(st && typeof st === "object"),
      )
      .map((st, idx) => ({
        step: typeof st.step === "number" ? st.step : idx + 1,
        title: typeof st.title === "string" ? st.title : "",
      })),
  };
}

function buildContentJson(
  section: HomepageSectionDto,
  draft: SectionDraft,
): Record<string, unknown> {
  const base = { ...(section.contentJson ?? {}) } as Record<string, unknown>;
  const key = section.sectionKey;

  if (key === "hero") {
    const slides = draft.heroSlides
      .map((sl) => ({
        image: sl.image.trim(),
        ...(sl.title.trim() ? { title: sl.title.trim() } : {}),
      }))
      .filter((sl) => sl.image.length > 0);
    const trustStrip = draft.heroTrustStrip
      .map((item) => item.trim())
      .filter(Boolean);
    return {
      ...base,
      eyebrow: draft.eyebrow.trim(),
      headline: draft.headline.trim() || draft.title.trim(),
      subheadline: draft.subheadline.trim(),
      hero_image: draft.heroImage.trim() || "/images/hero-lab.webp",
      hero_caption: draft.heroCaption.trim(),
      slides,
      trust_strip: trustStrip,
      primary_cta_label: draft.primaryCtaLabel.trim(),
      primary_cta_href: draft.primaryCtaHref.trim() || "/products",
      secondary_cta_label: draft.secondaryCtaLabel.trim(),
      secondary_cta_href: draft.secondaryCtaHref.trim() || "/enquiry",
    };
  }

  if (key === "company_intro") {
    return {
      ...base,
      eyebrow: draft.eyebrow.trim(),
      headline: draft.headline.trim() || draft.title.trim(),
      body: draft.body.trim(),
      metrics: draft.metrics
        .map((m) => ({ label: m.label.trim(), value: m.value.trim() }))
        .filter((m) => m.label || m.value),
    };
  }

  if (key === "industries") {
    return {
      ...base,
      headline: draft.headline.trim() || draft.title.trim(),
      items: draft.items.map((x) => x.trim()).filter(Boolean),
    };
  }

  if (key === "manufacturing_qc") {
    return {
      ...base,
      headline: draft.headline.trim() || draft.title.trim(),
      steps: draft.steps
        .filter((s) => s.title.trim())
        .map((s, idx) => ({ step: idx + 1, title: s.title.trim() })),
    };
  }

  if (key === "bulk_cta") {
    return {
      ...base,
      headline: draft.headline.trim() || draft.title.trim(),
      cta_label: draft.ctaLabel.trim() || "Submit Bulk Enquiry",
      cta_href: draft.ctaHref.trim() || "/enquiry",
    };
  }

  return {
    ...base,
    ...(draft.eyebrow.trim() ? { eyebrow: draft.eyebrow.trim() } : {}),
    headline: draft.headline.trim() || draft.title.trim(),
    ...(draft.body.trim() ? { body: draft.body.trim() } : {}),
  };
}

export function CmsSectionsTab({
  sections,
  onPutCms,
}: {
  sections: HomepageSectionDto[];
  onPutCms: (
    payload: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
}) {
  const [editingSecKey, setEditingSecKey] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<SectionDraft | null>(null);
  const [uploadingHero, setUploadingHero] = React.useState(false);
  const [uploadingSlideIdx, setUploadingSlideIdx] = React.useState<
    number | "new" | null
  >(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  async function handleHeroUpload(file: File) {
    setUploadingHero(true);
    setUploadError(null);
    try {
      const res = await uploadAdminStorageFile(file, "public");
      const url = res.publicUrl;
      if (url) {
        setDraft((prev) => (prev ? { ...prev, heroImage: url } : prev));
      }
    } catch (err) {
      setUploadError(
        getFriendlyErrorMessage(err, "Could not upload banner image."),
      );
    } finally {
      setUploadingHero(false);
    }
  }

  async function handleSlideUpload(file: File, targetIdx: number | "new") {
    setUploadingSlideIdx(targetIdx);
    setUploadError(null);
    try {
      const res = await uploadAdminStorageFile(file, "public");
      const url = res.publicUrl;
      if (url) {
        setDraft((prev) => {
          if (!prev) return prev;
          if (targetIdx === "new") {
            return {
              ...prev,
              heroSlides: [...prev.heroSlides, { image: url, title: "" }],
            };
          }
          const next = [...prev.heroSlides];
          const existing = next[targetIdx] ?? { image: "", title: "" };
          next[targetIdx] = { ...existing, image: url };
          return { ...prev, heroSlides: next };
        });
      }
    } catch (err) {
      setUploadError(
        getFriendlyErrorMessage(err, "Could not upload carousel slide image."),
      );
    } finally {
      setUploadingSlideIdx(null);
    }
  }

  async function saveSection(s: HomepageSectionDto) {
    if (!draft) return;
    const contentJson = buildContentJson(s, draft);
    const ok = await onPutCms(
      {
        entity: "homepage_section",
        sectionKey: s.sectionKey,
        title: draft.title.trim() || s.title,
        contentJson,
        sortOrder: s.sortOrder,
        isVisible: s.isVisible,
      },
      `Saved changes to "${draft.title || s.title}".`,
    );
    if (ok) {
      setEditingSecKey(null);
      setDraft(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Reorder, show or hide, and update any homepage section below without
        editing code.
      </p>

      {sections.map((s, idx) => {
        const meta = SECTION_DISPLAY_META[s.sectionKey] ?? {
          label: s.title,
          description: "Custom homepage section content.",
        };
        const isEditing = editingSecKey === s.sectionKey && draft !== null;

        return (
          <Card key={s.id}>
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="champagne">{meta.label}</Badge>
                    <span className="font-semibold text-sm text-charcoal">
                      {s.title}
                    </span>
                    <StatusBadge
                      status={s.isVisible ? "published" : "archived"}
                      label={s.isVisible ? "Visible" : "Hidden"}
                    />
                  </div>
                  <p className="text-xs text-muted">{meta.description}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    title="Move section up"
                    aria-label={`Move ${s.title} up`}
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...sections];
                      const [m] = next.splice(idx, 1);
                      if (m) next.splice(idx - 1, 0, m);
                      void onPutCms(
                        {
                          entity: "reorder_sections",
                          orderedIds: next.map((x) => x.id),
                        },
                        "Homepage section order updated.",
                      );
                    }}
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    title="Move section down"
                    aria-label={`Move ${s.title} down`}
                    disabled={idx === sections.length - 1}
                    onClick={() => {
                      const next = [...sections];
                      const [m] = next.splice(idx, 1);
                      if (m) next.splice(idx + 1, 0, m);
                      void onPutCms(
                        {
                          entity: "reorder_sections",
                          orderedIds: next.map((x) => x.id),
                        },
                        "Homepage section order updated.",
                      );
                    }}
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant={isEditing ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => {
                      setUploadError(null);
                      if (isEditing) {
                        setEditingSecKey(null);
                        setDraft(null);
                      } else {
                        setEditingSecKey(s.sectionKey);
                        setDraft(buildDraftFromSection(s));
                      }
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {isEditing ? "Close Editor" : "Edit Content"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void onPutCms(
                        {
                          entity: "homepage_section",
                          sectionKey: s.sectionKey,
                          title: s.title,
                          contentJson: s.contentJson,
                          sortOrder: s.sortOrder,
                          isVisible: !s.isVisible,
                        },
                        s.isVisible
                          ? `"${s.title}" hidden from homepage.`
                          : `"${s.title}" is now visible on homepage.`,
                      )
                    }
                  >
                    {s.isVisible ? "Hide" : "Show"}
                  </Button>
                </div>
              </div>

              {isEditing && draft ? (
                <div className="space-y-5 border-t border-border-subtle pt-4">
                  {uploadError ? (
                    <Alert variant="error">{uploadError}</Alert>
                  ) : null}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField
                      label="Display Heading on Page"
                      htmlFor={`sec-head-${s.id}`}
                    >
                      <Input
                        id={`sec-head-${s.id}`}
                        value={draft.headline}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            headline: e.target.value,
                            title: e.target.value || draft.title,
                          })
                        }
                      />
                    </FormField>

                    {s.sectionKey === "hero" ||
                    s.sectionKey === "company_intro" ? (
                      <FormField
                        label="Small Label Above Heading"
                        htmlFor={`sec-eye-${s.id}`}
                        hint="Shown in gold text above the main heading"
                      >
                        <Input
                          id={`sec-eye-${s.id}`}
                          placeholder="e.g. Since 2002 • Indore, India"
                          value={draft.eyebrow}
                          onChange={(e) =>
                            setDraft({ ...draft, eyebrow: e.target.value })
                          }
                        />
                      </FormField>
                    ) : null}
                  </div>

                  {s.sectionKey === "hero" ? (
                    <div className="space-y-4">
                      <FormField
                        label="Hero Description / Subheadline"
                        htmlFor={`sec-sub-${s.id}`}
                      >
                        <Textarea
                          id={`sec-sub-${s.id}`}
                          rows={2}
                          value={draft.subheadline}
                          onChange={(e) =>
                            setDraft({ ...draft, subheadline: e.target.value })
                          }
                        />
                      </FormField>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 rounded-lg border border-border-subtle bg-champagne-soft/30 p-4">
                        <div className="space-y-3">
                          <FormField
                            label="Primary Button Text"
                            htmlFor={`sec-cta1-${s.id}`}
                          >
                            <Input
                              id={`sec-cta1-${s.id}`}
                              placeholder="Explore Catalogue"
                              value={draft.primaryCtaLabel}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  primaryCtaLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <DestinationPicker
                            id={`sec-href1-${s.id}`}
                            label="Primary Button Destination"
                            value={draft.primaryCtaHref}
                            onChange={(primaryCtaHref) =>
                              setDraft({ ...draft, primaryCtaHref })
                            }
                          />
                        </div>

                        <div className="space-y-3">
                          <FormField
                            label="Secondary Button Text"
                            htmlFor={`sec-cta2-${s.id}`}
                          >
                            <Input
                              id={`sec-cta2-${s.id}`}
                              placeholder="Request Bulk Quote"
                              value={draft.secondaryCtaLabel}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  secondaryCtaLabel: e.target.value,
                                })
                              }
                            />
                          </FormField>
                          <DestinationPicker
                            id={`sec-href2-${s.id}`}
                            label="Secondary Button Destination"
                            value={draft.secondaryCtaHref}
                            onChange={(secondaryCtaHref) =>
                              setDraft({ ...draft, secondaryCtaHref })
                            }
                          />
                        </div>
                      </div>

                      <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-charcoal">
                              Primary Hero Photo (Carousel Slide 1)
                            </p>
                            <p className="text-xs text-muted">
                              Upload a landscape photo (JPG, PNG, WebP, or AVIF)
                              or paste an image link.
                            </p>
                          </div>
                          <label className="inline-flex items-center gap-1.5 rounded border border-champagne bg-champagne-soft/40 px-3 py-1.5 text-xs font-semibold text-champagne hover:bg-champagne-soft cursor-pointer">
                            <Upload
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {uploadingHero
                              ? "Uploading..."
                              : "Upload Slide 1 Photo"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              disabled={uploadingHero}
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleHeroUpload(file);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                          <img
                            src={draft.heroImage}
                            alt="Hero banner preview"
                            className="h-20 w-32 rounded border border-border-subtle object-cover bg-frame shrink-0"
                          />
                          <div className="flex-1 w-full grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <FormField
                              label="Photo URL"
                              htmlFor={`sec-img-${s.id}`}
                            >
                              <Input
                                id={`sec-img-${s.id}`}
                                value={draft.heroImage}
                                onChange={(e) =>
                                  setDraft({
                                    ...draft,
                                    heroImage: e.target.value,
                                  })
                                }
                              />
                            </FormField>
                            <FormField
                              label="Photo Caption"
                              htmlFor={`sec-cap-${s.id}`}
                            >
                              <Input
                                id={`sec-cap-${s.id}`}
                                value={draft.heroCaption}
                                onChange={(e) =>
                                  setDraft({
                                    ...draft,
                                    heroCaption: e.target.value,
                                  })
                                }
                              />
                            </FormField>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-charcoal">
                              Additional Carousel Slides (
                              {draft.heroSlides.length})
                            </p>
                            <p className="text-xs text-muted">
                              Add extra slides shown in the right-side hero
                              carousel. If left empty, visible Gallery photos
                              are used automatically.
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 rounded border border-champagne bg-champagne-soft/40 px-3 py-1.5 text-xs font-semibold text-champagne hover:bg-champagne-soft cursor-pointer">
                              <Upload
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {uploadingSlideIdx === "new"
                                ? "Uploading..."
                                : "Upload Slide"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/avif"
                                disabled={uploadingSlideIdx !== null}
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void handleSlideUpload(file, "new");
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  heroSlides: [
                                    ...draft.heroSlides,
                                    { image: "", title: "" },
                                  ],
                                })
                              }
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add URL
                            </Button>
                          </div>
                        </div>

                        {draft.heroSlides.length > 0 ? (
                          <div className="space-y-3">
                            {draft.heroSlides.map((slide, slIdx) => (
                              <div
                                key={slIdx}
                                className="flex flex-col sm:flex-row gap-3 items-start sm:items-center rounded-md border border-border-subtle bg-ivory/60 p-3"
                              >
                                <div className="flex items-center gap-2 shrink-0">
                                  {slide.image ? (
                                    <img
                                      src={slide.image}
                                      alt={`Slide ${slIdx + 2} preview`}
                                      className="h-16 w-24 rounded border border-border-subtle object-cover bg-frame"
                                    />
                                  ) : (
                                    <div className="flex h-16 w-24 items-center justify-center rounded border border-dashed border-border-subtle bg-surface text-xs text-muted">
                                      No image
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 w-full grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  <Input
                                    aria-label={`Slide ${slIdx + 2} image URL`}
                                    placeholder="Image URL (/images/... or https://...)"
                                    value={slide.image}
                                    onChange={(e) => {
                                      const next = [...draft.heroSlides];
                                      next[slIdx] = {
                                        ...slide,
                                        image: e.target.value,
                                      };
                                      setDraft({ ...draft, heroSlides: next });
                                    }}
                                  />
                                  <Input
                                    aria-label={`Slide ${slIdx + 2} caption`}
                                    placeholder="Slide caption (optional)"
                                    value={slide.title}
                                    onChange={(e) => {
                                      const next = [...draft.heroSlides];
                                      next[slIdx] = {
                                        ...slide,
                                        title: e.target.value,
                                      };
                                      setDraft({ ...draft, heroSlides: next });
                                    }}
                                  />
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <label
                                    title="Upload / replace slide image"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle bg-surface text-charcoal hover:bg-champagne-soft cursor-pointer"
                                  >
                                    <Upload
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp,image/avif"
                                      disabled={uploadingSlideIdx !== null}
                                      className="sr-only"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file)
                                          void handleSlideUpload(file, slIdx);
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={slIdx === 0}
                                    aria-label="Move slide up"
                                    onClick={() => {
                                      const next = [...draft.heroSlides];
                                      const [moved] = next.splice(slIdx, 1);
                                      if (moved)
                                        next.splice(slIdx - 1, 0, moved);
                                      setDraft({ ...draft, heroSlides: next });
                                    }}
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={
                                      slIdx === draft.heroSlides.length - 1
                                    }
                                    aria-label="Move slide down"
                                    onClick={() => {
                                      const next = [...draft.heroSlides];
                                      const [moved] = next.splice(slIdx, 1);
                                      if (moved)
                                        next.splice(slIdx + 1, 0, moved);
                                      setDraft({ ...draft, heroSlides: next });
                                    }}
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Remove slide"
                                    onClick={() =>
                                      setDraft({
                                        ...draft,
                                        heroSlides: draft.heroSlides.filter(
                                          (_, i) => i !== slIdx,
                                        ),
                                      })
                                    }
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-charcoal">
                              Hero Trust Strip (Fragrance Highlights —{" "}
                              {draft.heroTrustStrip.length})
                            </p>
                            <p className="text-xs text-muted">
                              Scrolling ribbon attached directly below the hero
                              &amp; carousel (recommended: 3–5 short fragrance
                              highlights).
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                heroTrustStrip: [...draft.heroTrustStrip, ""],
                              })
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add Highlight
                          </Button>
                        </div>

                        {draft.heroTrustStrip.length > 0 ? (
                          <div className="space-y-2">
                            {draft.heroTrustStrip.map((label, tsIdx) => (
                              <div
                                key={tsIdx}
                                className="flex items-center gap-2"
                              >
                                <Input
                                  aria-label={`Highlight ${tsIdx + 1}`}
                                  placeholder="e.g. Trusted Fragrance House Since 2002"
                                  value={label}
                                  onChange={(e) => {
                                    const next = [...draft.heroTrustStrip];
                                    next[tsIdx] = e.target.value;
                                    setDraft({
                                      ...draft,
                                      heroTrustStrip: next,
                                    });
                                  }}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  disabled={tsIdx === 0}
                                  aria-label="Move highlight up"
                                  onClick={() => {
                                    const next = [...draft.heroTrustStrip];
                                    const [moved] = next.splice(tsIdx, 1);
                                    if (moved !== undefined)
                                      next.splice(tsIdx - 1, 0, moved);
                                    setDraft({
                                      ...draft,
                                      heroTrustStrip: next,
                                    });
                                  }}
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  disabled={
                                    tsIdx === draft.heroTrustStrip.length - 1
                                  }
                                  aria-label="Move highlight down"
                                  onClick={() => {
                                    const next = [...draft.heroTrustStrip];
                                    const [moved] = next.splice(tsIdx, 1);
                                    if (moved !== undefined)
                                      next.splice(tsIdx + 1, 0, moved);
                                    setDraft({
                                      ...draft,
                                      heroTrustStrip: next,
                                    });
                                  }}
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label="Remove highlight"
                                  onClick={() =>
                                    setDraft({
                                      ...draft,
                                      heroTrustStrip:
                                        draft.heroTrustStrip.filter(
                                          (_, i) => i !== tsIdx,
                                        ),
                                    })
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-danger" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted italic">
                            No highlights configured — strip is hidden until you
                            add at least one item.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {s.sectionKey === "company_intro" ? (
                    <div className="space-y-4">
                      <FormField
                        label="Company Description Paragraph"
                        htmlFor={`sec-body-${s.id}`}
                      >
                        <Textarea
                          id={`sec-body-${s.id}`}
                          rows={3}
                          placeholder="Short introduction shown alongside your company stats..."
                          value={draft.body}
                          onChange={(e) =>
                            setDraft({ ...draft, body: e.target.value })
                          }
                        />
                      </FormField>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                            Key Business Metrics
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                metrics: [
                                  ...draft.metrics,
                                  { label: "", value: "" },
                                ],
                              })
                            }
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add Metric
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {draft.metrics.map((metric, mIdx) => (
                            <div
                              key={mIdx}
                              className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                            >
                              <Input
                                aria-label={`Metric ${mIdx + 1} label`}
                                placeholder="Label (e.g. Formulations)"
                                value={metric.label}
                                onChange={(e) => {
                                  const next = [...draft.metrics];
                                  next[mIdx] = {
                                    ...metric,
                                    label: e.target.value,
                                  };
                                  setDraft({ ...draft, metrics: next });
                                }}
                              />
                              <Input
                                aria-label={`Metric ${mIdx + 1} value`}
                                placeholder="Value (e.g. 400+)"
                                value={metric.value}
                                onChange={(e) => {
                                  const next = [...draft.metrics];
                                  next[mIdx] = {
                                    ...metric,
                                    value: e.target.value,
                                  };
                                  setDraft({ ...draft, metrics: next });
                                }}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Remove metric"
                                className="text-muted hover:text-locked shrink-0"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    metrics: draft.metrics.filter(
                                      (_, i) => i !== mIdx,
                                    ),
                                  })
                                }
                              >
                                <Trash2
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {s.sectionKey === "industries" ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Industries List ({draft.items.length})
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setDraft({ ...draft, items: [...draft.items, ""] })
                          }
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Industry
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {draft.items.map((item, iIdx) => (
                          <div key={iIdx} className="flex items-center gap-2">
                            <Input
                              aria-label={`Industry ${iIdx + 1}`}
                              placeholder="Industry name (e.g. Agarbatti)"
                              value={item}
                              onChange={(e) => {
                                const next = [...draft.items];
                                next[iIdx] = e.target.value;
                                setDraft({ ...draft, items: next });
                              }}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Remove industry"
                              className="text-muted hover:text-locked shrink-0"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  items: draft.items.filter(
                                    (_, i) => i !== iIdx,
                                  ),
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {s.sectionKey === "manufacturing_qc" ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Manufacturing Stages ({draft.steps.length})
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              steps: [
                                ...draft.steps,
                                { step: draft.steps.length + 1, title: "" },
                              ],
                            })
                          }
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Stage
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {draft.steps.map((stepRow, sIdx) => (
                          <div key={sIdx} className="flex items-center gap-2">
                            <Badge variant="champagne" className="shrink-0">
                              Stage {sIdx + 1}
                            </Badge>
                            <Input
                              aria-label={`Stage ${sIdx + 1} title`}
                              placeholder="Stage title (e.g. Batch QC Testing)"
                              value={stepRow.title}
                              onChange={(e) => {
                                const next = [...draft.steps];
                                next[sIdx] = {
                                  step: sIdx + 1,
                                  title: e.target.value,
                                };
                                setDraft({ ...draft, steps: next });
                              }}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Remove stage"
                              className="text-muted hover:text-locked shrink-0"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  steps: draft.steps.filter(
                                    (_, i) => i !== sIdx,
                                  ),
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {s.sectionKey === "bulk_cta" ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <FormField
                        label="Button Text"
                        htmlFor={`sec-bcta-${s.id}`}
                      >
                        <Input
                          id={`sec-bcta-${s.id}`}
                          placeholder="Submit Bulk Enquiry"
                          value={draft.ctaLabel}
                          onChange={(e) =>
                            setDraft({ ...draft, ctaLabel: e.target.value })
                          }
                        />
                      </FormField>
                      <DestinationPicker
                        id={`sec-bhref-${s.id}`}
                        label="Button Destination"
                        value={draft.ctaHref}
                        onChange={(ctaHref) => setDraft({ ...draft, ctaHref })}
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void saveSection(s)}
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      Save Changes
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingSecKey(null);
                        setDraft(null);
                      }}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
