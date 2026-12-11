import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Headset,
  Layers,
  ListChecks,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type ConsultancyBootstrapData,
  type ConsultancyLeadDto,
  type MatchPreviewResponse,
  type ServiceCategoryDto,
} from "@devashish/shared";
import {
  createConsultancyLeadV2,
  fetchConsultancyBootstrap,
  fetchConsultancyMatchPreview,
  trackConsultancyEvent,
} from "@/api";
import {
  ConsultancyCategoryIcon,
  PackagePlanCard,
} from "@/components/consultancy";
import {
  Alert,
  Badge,
  Button,
  CardSkeletonGrid,
  EmptyState,
  FormField,
  Input,
  SectionHeader,
  SelectField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/ui";
import { getFriendlyErrorMessage } from "@/lib/utils";
import { BusinessNavigatorWidget } from "./BusinessNavigatorWidget";

const BUSINESS_STAGES = [
  "Starting a New Brand",
  "Scaling Existing Factory",
  "Export / Wholesale Buyer",
  "Private Label / Contract Buyer",
] as const;

type SectionTone = "ivory" | "surface" | "indigo" | "champagne";

function toneClasses(tone?: SectionTone): string {
  switch (tone) {
    case "indigo":
      return "bg-indigo text-surface border-y border-indigo/20";
    case "surface":
      return "bg-surface text-charcoal border-y border-border-subtle";
    case "champagne":
      return "bg-champagne-soft/60 text-charcoal border-y border-champagne/25";
    default:
      return "bg-ivory text-charcoal border-y border-border-subtle";
  }
}

export function ConsultancyLandingPage() {
  const [searchParams] = useSearchParams();
  const isDraftPreview = searchParams.get("preview") === "draft";

  const [bootstrap, setBootstrap] =
    React.useState<ConsultancyBootstrapData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedCategoryIds, setSelectedCategoryIds] = React.useState<
    string[]
  >([]);
  const [cityFilter, setCityFilter] = React.useState("");
  const [matchData, setMatchData] = React.useState<MatchPreviewResponse | null>(
    null,
  );
  const [matchLoading, setMatchLoading] = React.useState(false);

  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("");
  const [businessStage, setBusinessStage] = React.useState<string>(
    BUSINESS_STAGES[0],
  );
  const [notes, setNotes] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const [submittingLead, setSubmittingLead] = React.useState(false);
  const [leadError, setLeadError] = React.useState<string | null>(null);
  const [createdLead, setCreatedLead] =
    React.useState<ConsultancyLeadDto | null>(null);
  const [openFaqId, setOpenFaqId] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    fetchConsultancyBootstrap(isDraftPreview)
      .then((res) => {
        if (!active) return;
        setBootstrap(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    void trackConsultancyEvent({ eventName: "consultancy_page_view" });
    return () => {
      active = false;
    };
  }, [isDraftPreview]);

  const categories = React.useMemo(
    () =>
      (bootstrap?.categories ?? []).filter((c) => c.isVisible && c.isActive),
    [bootstrap?.categories],
  );
  const packages = bootstrap?.packages ?? [];
  const formConfig = bootstrap?.formConfig;
  const sections = bootstrap?.sections ?? [];

  const selectedCategories = React.useMemo(
    () => categories.filter((c) => selectedCategoryIds.includes(c.id)),
    [categories, selectedCategoryIds],
  );

  React.useEffect(() => {
    if (loading) return;
    let active = true;
    setMatchLoading(true);
    fetchConsultancyMatchPreview({
      categoryIds: selectedCategoryIds,
      categoryNames: selectedCategories.map((c) => c.name),
      city: cityFilter,
    })
      .then((res) => {
        if (active) setMatchData(res);
      })
      .catch(() => {
        if (active) setMatchData(null);
      })
      .finally(() => {
        if (active) setMatchLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loading, selectedCategoryIds, selectedCategories, cityFilter]);

  function toggleCategory(cat: ServiceCategoryDto) {
    setSelectedCategoryIds((prev) => {
      const exists = prev.includes(cat.id);
      const next = exists
        ? prev.filter((id) => id !== cat.id)
        : [...prev, cat.id];
      void trackConsultancyEvent({
        eventName: exists ? "service_removed" : "service_selected",
        categorySlug: cat.slug,
        metadataJson: { name: cat.name },
      });
      return next;
    });
  }

  function scrollToId(id: string) {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLeadError(null);
    if (name.trim().length < 2) {
      setLeadError("Please enter your full name.");
      return;
    }
    if (phone.trim().length < 7) {
      setLeadError("Please enter a valid phone or WhatsApp number.");
      return;
    }

    setSubmittingLead(true);
    try {
      const lead = await createConsultancyLeadV2({
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        businessStage,
        sourceTrack: "quote",
        selectedCategoryIds,
        selectedCategoryNames: selectedCategories.map(
          (c) => c.shortTag || c.name,
        ),
        answers: [
          ...(notes.trim()
            ? [
                {
                  fieldKey: "notes",
                  fieldLabel: "Additional Requirements",
                  fieldType: "textarea",
                  valueJson: notes.trim(),
                },
              ]
            : []),
        ],
        website: honeypot,
      });
      setCreatedLead(lead);
    } catch (err) {
      setLeadError(
        getFriendlyErrorMessage(
          err,
          "Unable to submit your consultancy quote request. Please try again.",
        ),
      );
    } finally {
      setSubmittingLead(false);
    }
  }

  const heroSection = sections.find((s) => s.type === "hero");
  const extraSections = sections.filter(
    (s) =>
      s.type === "faq" || s.type === "rich_text" || s.type === "cta_banner",
  );
  const showTray = selectedCategoryIds.length > 0;
  const totalVerified = categories.reduce(
    (sum, c) => sum + (c.verifiedVendorCount ?? 0),
    0,
  );
  const whatsappNumber = formConfig?.whatsappNumber || "+91 75668 06680";
  const helpWhatsAppUrl = buildWhatsAppLink(whatsappNumber, {
    skipDefaultGreeting: true,
    customMessage:
      "Namaste, I want to know more about the Vendor Directory & Business Consultancy.",
  });

  const journeySteps = [
    {
      n: 1,
      title: "Pick your services",
      text: "Select the supplier & service categories you need.",
      icon: ListChecks,
      target: "step-1-selector",
    },
    {
      n: 2,
      title: "Choose a bundle",
      text: "Unlock verified contacts at the access level you want.",
      icon: Layers,
      target: "plans",
    },
    {
      n: 3,
      title: "Get a free quote",
      text: "Not sure? Our advisors call you back with a custom plan.",
      icon: Headset,
      target: "consultancy-form",
    },
  ];

  return (
    <main className={showTray ? "pb-28" : "pb-0"}>
      {bootstrap?.isPreviewDraft ? (
        <div className="bg-champagne text-surface px-4 py-2 text-center text-xs font-semibold">
          Admin Draft Preview Mode — Unpublished changes shown below.
        </div>
      ) : null}

      {/* 1. HERO */}
      <section className="hero-indigo relative overflow-hidden text-surface">
        <div
          className="dot-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 lg:px-8 lg:pt-20 lg:pb-32">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="fade-up lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-surface/90 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {heroSection?.eyebrow ??
                  "Zero-to-End Fragrance Business Ecosystem"}
              </span>
              <h1 className="text-3xl font-bold leading-tight text-surface sm:text-4xl lg:text-5xl">
                {heroSection?.title ??
                  "Verified Suppliers & Turnkey Business Consultancy"}
              </h1>
              <p className="max-w-xl text-base sm:text-lg text-surface/80 leading-relaxed">
                {heroSection?.subtitle ??
                  "Pick your required business services, choose a zero-to-end supplier bundle, or request a free custom consultation."}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => scrollToId("step-1-selector")}
                >
                  Find My Suppliers
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto border-white/25 bg-white/5 text-surface shadow-none hover:bg-surface hover:text-indigo"
                  onClick={() => scrollToId("consultancy-form")}
                >
                  <Headset className="h-4 w-4" aria-hidden="true" />
                  Free Consultation
                </Button>
              </div>

              <dl className="grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
                {[
                  {
                    label: "Verified suppliers",
                    value: loading ? "—" : `${totalVerified}`,
                  },
                  {
                    label: "Service categories",
                    value: loading ? "—" : categories.length,
                  },
                  {
                    label: "Cities covered",
                    value: matchData ? matchData.cities.length : "—",
                  },
                ].map((stat) => (
                  <div key={stat.label}>
                    <dt className="text-xs uppercase tracking-wide text-surface/55">
                      {stat.label}
                    </dt>
                    <dd className="mt-1 text-3xl font-semibold text-[#e9d5a8]">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="fade-up lg:col-span-5 [animation-delay:120ms]">
              <div className="glass-panel p-6 sm:p-7 space-y-5 shadow-2xl shadow-black/20">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-champagne text-surface">
                    <BadgeCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="font-semibold text-surface">
                    {bootstrap?.benefitsHeading ??
                      "Included With Active Membership"}
                  </p>
                </div>
                <ul className="space-y-3 text-sm text-surface/85">
                  {(bootstrap?.benefitsList ?? [])
                    .slice(0, 5)
                    .map((line, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span className="leading-relaxed">{line}</span>
                      </li>
                    ))}
                </ul>
                <div className="flex items-center gap-2 rounded-xl bg-black/15 px-4 py-3 text-xs text-surface/75">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  Every supplier is manually verified by our team before
                  listing.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS (overlapping strip) */}
      <section
        aria-label="How it works"
        className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 sm:px-6 lg:px-8"
      >
        <ol className="grid grid-cols-1 gap-1 sm:gap-3 rounded-2xl border border-border-subtle bg-surface p-3 shadow-lifted sm:grid-cols-3">
          {journeySteps.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.n}>
                <button
                  type="button"
                  onClick={() => scrollToId(step.target)}
                  className="group flex h-full w-full items-start gap-3.5 rounded-xl p-3 sm:p-4 text-left transition-colors hover:bg-ivory cursor-pointer"
                >
                  <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-soft text-indigo transition-colors group-hover:bg-indigo group-hover:text-surface">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-champagne text-xs font-bold text-surface ring-2 ring-surface">
                      {step.n}
                    </span>
                  </span>
                  <span className="space-y-0.5">
                    <span className="flex items-center gap-1 text-sm font-semibold text-charcoal">
                      {step.title}
                      <ArrowRight
                        className="h-3.5 w-3.5 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="block text-xs text-muted leading-relaxed">
                      {step.text}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 3. SERVICES SELECTOR */}
      <section
        id="step-1-selector"
        className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 lg:px-8 space-y-6"
      >
        <SectionHeader
          eyebrow="Step 1 · Select what you need"
          title="What does your business need?"
          description="Tap the services you need for your factory or brand. We'll instantly show matching verified suppliers below and attach them to your quote."
          tone="indigo"
          actions={
            selectedCategoryIds.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedCategoryIds([])}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear {selectedCategoryIds.length} selected
              </Button>
            ) : null
          }
        />

        {loading ? (
          <CardSkeletonGrid count={6} />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No service categories configured"
            description="Add services from Admin Studio to display them here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const selected = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCategory(cat)}
                  className={`group card-glare relative flex items-start gap-3.5 rounded-xl border bg-surface p-4 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo ${
                    selected
                      ? "border-indigo bg-indigo-soft/50 ring-1 ring-indigo shadow-soft"
                      : "border-border-subtle shadow-2xs hover:border-indigo/40 hover:shadow-soft hover:-translate-y-0.5"
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      selected
                        ? "bg-indigo text-surface"
                        : "bg-indigo-soft text-indigo group-hover:bg-indigo/10"
                    }`}
                  >
                    <ConsultancyCategoryIcon icon={cat.icon} />
                  </span>
                  <span className="min-w-0 flex-1 space-y-1 pr-6">
                    <span className="block font-semibold text-charcoal leading-snug">
                      {cat.shortTag || cat.name}
                    </span>
                    {cat.description ? (
                      <span className="block text-xs text-muted leading-relaxed line-clamp-2">
                        {cat.description}
                      </span>
                    ) : null}
                    <span
                      className={`inline-flex items-center gap-1 pt-0.5 text-xs font-medium ${
                        cat.verifiedVendorCount > 0
                          ? "text-success"
                          : "text-muted"
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {cat.verifiedVendorCount > 0
                        ? `${cat.verifiedVendorCount} verified suppliers`
                        : "Suppliers coming soon"}
                    </span>
                  </span>
                  <span
                    className={`absolute right-3.5 top-3.5 flex h-6 w-6 items-center justify-center rounded-full border transition-all ${
                      selected
                        ? "border-indigo bg-indigo text-surface scale-100"
                        : "border-border-strong bg-surface text-transparent group-hover:border-indigo/50"
                    }`}
                    aria-hidden="true"
                  >
                    {selected ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 text-muted/60" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* LIVE DIRECTORY PREVIEW */}
        <div
          id="step-2-preview"
          className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-soft"
        >
          <div className="flex flex-col gap-3 border-b border-border-subtle bg-frame/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
                <Search className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-charcoal">
                  Live supplier preview
                  <span className="ml-2 inline-flex items-center rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success align-middle">
                    {matchData?.totalMatched ?? 0} matched
                  </span>
                </p>
                <p className="text-xs text-muted">
                  {selectedCategories.length > 0
                    ? `Showing suppliers for ${selectedCategories
                        .map((c) => c.shortTag || c.name)
                        .join(", ")}.`
                    : "Showing suppliers across all categories."}{" "}
                  Phone, WhatsApp &amp; social handles unlock with a bundle.
                </p>
              </div>
            </div>
            <div className="w-full sm:w-52 shrink-0">
              <SelectField
                ariaLabel="Filter matched suppliers by city"
                value={cityFilter}
                onValueChange={(nextCity) => {
                  setCityFilter(nextCity);
                  void trackConsultancyEvent({
                    eventName: "city_filter_changed",
                    city: nextCity || undefined,
                  });
                }}
                options={[
                  {
                    value: "",
                    label: `All Cities (${matchData?.cities.length ?? 0})`,
                  },
                  ...(matchData?.cities ?? []).map((c) => ({
                    value: c,
                    label: c,
                  })),
                ]}
              />
            </div>
          </div>

          {matchLoading ? (
            <div
              className="space-y-2 p-5"
              role="status"
              aria-label="Matching suppliers"
            >
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-champagne-soft/70"
                />
              ))}
            </div>
          ) : !matchData || matchData.vendors.length === 0 ? (
            <div className="px-5 py-10 text-center space-y-3">
              <p className="text-sm font-medium text-charcoal">
                No verified suppliers found for this filter yet.
              </p>
              {matchData?.alternativeCategories.length ? (
                <>
                  <p className="text-xs text-muted">
                    Try one of these instead:
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {matchData.alternativeCategories.map((alt) => (
                      <Button
                        key={alt.id}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCityFilter("");
                          setSelectedCategoryIds((prev) =>
                            prev.includes(alt.id) ? prev : [...prev, alt.id],
                          );
                        }}
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        {alt.shortTag || alt.name} ({alt.verifiedVendorCount})
                      </Button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <>
              {/* Mobile: cards */}
              <ul className="divide-y divide-border-subtle md:hidden">
                {matchData.vendors.slice(0, 6).map((v) => (
                  <li key={v.id} className="space-y-1.5 px-5 py-4">
                    <p className="flex items-start gap-1.5 font-medium text-charcoal">
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      {v.displayName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pl-5.5 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {v.city}
                        {v.state ? `, ${v.state}` : ""}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {v.category}
                      </Badge>
                    </div>
                    <p className="pl-5.5 inline-flex items-center gap-1.5 text-xs font-medium text-champagne">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span className="select-none blur-[3px]">
                        +91 98••• •••••
                      </span>
                      Unlock with bundle
                    </p>
                  </li>
                ))}
              </ul>
              {/* Desktop: table */}
              <div className="hidden md:block [&>div]:rounded-none [&>div]:border-0 [&>div]:shadow-none">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Verified supplier</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Specialty</TableHead>
                      <TableHead>Contact</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matchData.vendors.slice(0, 6).map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium text-charcoal">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck
                              className="h-4 w-4 text-success shrink-0"
                              aria-hidden="true"
                            />
                            {v.displayName}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            {v.city}
                            {v.state ? `, ${v.state}` : ""}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {v.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted max-w-xs truncate">
                          {v.specialty}
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-medium text-champagne">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span className="select-none font-mono blur-[3px]">
                              +91 98••• •••••
                            </span>
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-col items-center justify-between gap-3 border-t border-border-subtle bg-champagne-soft/40 px-5 py-4 sm:flex-row">
                <p className="text-xs text-charcoal">
                  <Lock
                    className="mr-1 inline h-3.5 w-3.5 text-champagne"
                    aria-hidden="true"
                  />
                  Unlock direct phone, WhatsApp &amp; social handles for all{" "}
                  <strong>{matchData.totalMatched}</strong> matched suppliers.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => scrollToId("plans")}
                >
                  View bundles
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 4. PRICING BUNDLES */}
      {packages.length > 0 ? (
        <section
          id="plans"
          className="relative border-y border-border-subtle bg-surface py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="mx-auto max-w-2xl text-center space-y-3">
              <p className="eyebrow-label text-indigo">
                Step 2 · Choose your bundle
              </p>
              <h2 className="text-3xl font-semibold leading-tight text-charcoal sm:text-4xl">
                Simple plans. Pay only for the access you need.
              </h2>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                Even the starter bundle unlocks all core Agarbatti manufacturing
                suppliers. Upgrade when you want D2C branding agencies, social
                handles, CSV export and export partners.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:items-stretch">
              {packages.map((pkg) => (
                <PackagePlanCard
                  key={pkg.id}
                  pkg={pkg}
                  coverage={
                    bootstrap
                      ? {
                          verifiedVendors: bootstrap.totalVerifiedVendors,
                          cities: bootstrap.cities,
                        }
                      : null
                  }
                  showCreditsMeta
                  footerAction={
                    <Button
                      asChild
                      variant={pkg.isFeatured ? "consultancy" : "outline"}
                      size="lg"
                      className="w-full"
                      onClick={() =>
                        void trackConsultancyEvent({
                          eventName: "checkout_started",
                          metadataJson: { packageSlug: pkg.slug },
                        })
                      }
                    >
                      <Link to={`/consultancy/packages?plan=${pkg.slug}`}>
                        {pkg.isFeatured ? "Get Started" : "Choose Plan"}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  }
                />
              ))}
            </div>
            <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-success"
                  aria-hidden="true"
                />
                Secure payment
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap
                  className="h-3.5 w-3.5 text-champagne"
                  aria-hidden="true"
                />
                Instant portal access
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck
                  className="h-3.5 w-3.5 text-indigo"
                  aria-hidden="true"
                />
                Manually verified suppliers
              </span>
            </p>
          </div>
        </section>
      ) : null}

      {/* 5. FREE CUSTOM QUOTE */}
      <section
        id="consultancy-form"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-border-subtle bg-surface shadow-lifted lg:grid-cols-12">
          <aside className="hero-indigo relative p-7 text-surface sm:p-9 lg:col-span-5">
            <div
              className="dot-grid pointer-events-none absolute inset-0 opacity-40"
              aria-hidden="true"
            />
            <div className="relative space-y-6">
              <span className="inline-flex rounded-full bg-champagne px-3 py-1 text-xs font-semibold text-surface">
                Step 3 · 100% Free
              </span>
              <h2 className="text-3xl font-semibold leading-tight text-surface">
                {formConfig?.heading ?? "Request a Custom Consultancy Quote"}
              </h2>
              <p className="text-sm text-surface/75 leading-relaxed">
                {formConfig?.description ??
                  "Submit your selected services and requirements. Our team will share verified supplier options and help you choose the right bundle."}
              </p>
              <ul className="space-y-3 text-sm text-surface/85">
                {[
                  "Callback from an expert within 24 hours",
                  "Supplier shortlist matched to your city & budget",
                  "Honest advice on which bundle fits you",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                      aria-hidden="true"
                    />
                    {line}
                  </li>
                ))}
              </ul>
              {helpWhatsAppUrl ? (
                <a
                  href={helpWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-glare flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-4 transition-colors hover:bg-white/10"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs text-surface/60">
                      Prefer WhatsApp?
                    </span>
                    <span className="block font-semibold text-surface">
                      Chat at {whatsappNumber}
                    </span>
                  </span>
                </a>
              ) : null}
            </div>
          </aside>

          <div className="p-6 sm:p-9 lg:col-span-7">
            {createdLead ? (
              <div className="fade-up flex h-full flex-col items-center justify-center space-y-4 py-8 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success-soft ring-8 ring-success-soft/50">
                  <CheckCircle2
                    className="h-8 w-8 text-success"
                    aria-hidden="true"
                  />
                </span>
                <div className="space-y-2">
                  <Badge variant="success">
                    Reference: {createdLead.referenceCode}
                  </Badge>
                  <h3 className="text-2xl font-semibold text-charcoal">
                    {formConfig?.successHeading ??
                      "Consultancy Quote Request Logged"}
                  </h3>
                  <p className="mx-auto max-w-sm text-sm text-muted">
                    {formConfig?.successMessage ??
                      "Our advisory desk has received your request and will reach out shortly."}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {(() => {
                    const waUrl = buildWhatsAppLink(whatsappNumber, {
                      skipDefaultGreeting: true,
                      customMessage: `Namaste, I submitted consultancy request ${createdLead.referenceCode} for: ${createdLead.selections.map((s) => s.categoryName).join(", ") || "Business Consultancy"} (${createdLead.city || "India"}).`,
                    });
                    return waUrl ? (
                      <Button asChild variant="consultancy">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          Continue on WhatsApp
                        </a>
                      </Button>
                    ) : null;
                  })()}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCreatedLead(null);
                      setNotes("");
                    }}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    New Request
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleLeadSubmit}
                className="space-y-5"
                noValidate
              >
                {leadError ? <Alert variant="error">{leadError}</Alert> : null}

                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                />

                <div className="space-y-2">
                  <p className="text-sm font-medium text-charcoal">
                    Services you&apos;re interested in
                  </p>
                  {selectedCategories.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => scrollToId("step-1-selector")}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-border-strong px-4 py-3 text-left text-xs text-muted transition-colors hover:border-indigo/50 hover:text-indigo cursor-pointer"
                    >
                      None selected — that&apos;s fine, or tap to pick services
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCategories.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCategory(c)}
                          className="inline-flex items-center gap-1 rounded-full bg-indigo-soft px-3 py-1 text-xs font-medium text-indigo transition-colors hover:bg-indigo/15 cursor-pointer"
                          aria-label={`Remove ${c.shortTag || c.name}`}
                        >
                          {c.shortTag || c.name}
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Full Name" htmlFor="lead-name" required>
                    <Input
                      id="lead-name"
                      autoComplete="name"
                      placeholder="e.g. Rajesh Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </FormField>
                  <FormField
                    label="Phone / WhatsApp"
                    htmlFor="lead-phone"
                    required
                  >
                    <Input
                      id="lead-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+91 98..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </FormField>
                  <FormField label="City & State" htmlFor="lead-city">
                    <Input
                      id="lead-city"
                      autoComplete="address-level2"
                      placeholder="e.g. Indore, MP"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Business Stage" htmlFor="lead-stage">
                    <SelectField
                      id="lead-stage"
                      value={businessStage}
                      onValueChange={setBusinessStage}
                      options={BUSINESS_STAGES.map((s) => ({
                        value: s,
                        label: s,
                      }))}
                    />
                  </FormField>
                </div>

                <FormField
                  label="Anything else? (optional)"
                  htmlFor="lead-notes"
                >
                  <Textarea
                    id="lead-notes"
                    rows={3}
                    className="min-h-20"
                    placeholder="Target batch quantity, packaging type, or questions..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </FormField>

                <TurnstileWidget />
                <Button
                  type="submit"
                  variant="consultancy"
                  size="lg"
                  className="w-full"
                  isLoading={submittingLead}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {formConfig?.submitLabel ?? "Request Free Consultancy Quote"}
                </Button>
                <p className="text-center text-xs text-muted">
                  No spam. We only use your number to share your quote.
                </p>
              </form>
            )}
          </div>
        </div>

        <div className="mt-8">
          <BusinessNavigatorWidget
            categories={categories}
            initialSelectedIds={selectedCategoryIds}
          />
        </div>
      </section>

      {/* 6. FAQ / CMS NOTES */}
      {extraSections.map((sec) => {
        if (sec.type === "faq") {
          const faqs = (sec.faqs ?? []).filter((f) => f.isVisible !== false);
          if (!faqs.length) return null;
          return (
            <section key={sec.id} className={`${toneClasses(sec.tone)} py-16`}>
              <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
                <div className="lg:col-span-4 space-y-3">
                  {sec.eyebrow ? (
                    <p className="eyebrow-label text-indigo">{sec.eyebrow}</p>
                  ) : null}
                  <h2 className="text-3xl font-semibold leading-tight">
                    {sec.title}
                  </h2>
                  {sec.subtitle ? (
                    <p className="text-sm text-muted">{sec.subtitle}</p>
                  ) : null}
                  {helpWhatsAppUrl ? (
                    <a
                      href={helpWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-indigo hover:underline"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      Still have questions? Ask us
                    </a>
                  ) : null}
                </div>
                <div className="lg:col-span-8 divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface shadow-soft">
                  {faqs.map((fq) => {
                    const isOpen = openFaqId === fq.id;
                    return (
                      <div key={fq.id}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? null : fq.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer min-h-[52px] hover:bg-ivory/60 transition-colors"
                        >
                          <span className="font-semibold text-sm sm:text-[15px] text-charcoal">
                            {fq.question}
                          </span>
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all ${
                              isOpen
                                ? "rotate-45 border-indigo bg-indigo text-surface"
                                : "border-border-strong text-muted"
                            }`}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </button>
                        <div
                          className={`grid transition-[grid-template-rows] duration-300 ${
                            isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                          }`}
                        >
                          <div className="overflow-hidden">
                            <p className="px-5 pb-5 text-sm text-muted leading-relaxed">
                              {fq.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        return (
          <section key={sec.id} className={`${toneClasses(sec.tone)} py-14`}>
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-3">
              {sec.eyebrow ? (
                <p className="eyebrow-label text-champagne">{sec.eyebrow}</p>
              ) : null}
              <h2 className="text-3xl font-semibold">{sec.title}</h2>
              {sec.subtitle ? (
                <p className="text-sm opacity-85">{sec.subtitle}</p>
              ) : null}
              {sec.body ? (
                <p className="whitespace-pre-line text-sm">{sec.body}</p>
              ) : null}
            </div>
          </section>
        );
      })}

      {/* 7. FINAL CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-champagne px-6 py-10 text-center text-surface shadow-lifted sm:px-12 sm:py-14">
          <div
            className="dot-grid pointer-events-none absolute inset-0 opacity-50"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-2xl space-y-4">
            <Sparkles
              className="mx-auto h-7 w-7 text-surface/80"
              aria-hidden="true"
            />
            <h2 className="text-3xl font-semibold leading-tight text-surface sm:text-4xl">
              Ready to build your fragrance business?
            </h2>
            <p className="text-sm sm:text-base text-surface/85">
              Get verified supplier contacts today, or talk to an advisor for
              free — no commitment.
            </p>
            <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
              <Button
                type="button"
                size="lg"
                className="border-surface bg-surface text-champagne shadow-none hover:bg-ivory"
                onClick={() => scrollToId("plans")}
              >
                See bundles
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="border-surface/40 bg-transparent text-surface shadow-none hover:bg-surface/10"
                onClick={() => scrollToId("consultancy-form")}
              >
                Talk to an advisor
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* STICKY SELECTED-SERVICES TRAY */}
      {showTray ? (
        <div className="fade-up fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-4 sm:pb-4">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo/20 bg-surface/95 px-4 py-3 shadow-lifted backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo text-sm font-bold text-surface">
                {selectedCategoryIds.length}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-charcoal">
                  {selectedCategoryIds.length === 1
                    ? "1 service selected"
                    : `${selectedCategoryIds.length} services selected`}
                </p>
                <p className="truncate text-xs text-muted">
                  {matchData?.totalMatched ?? 0} verified suppliers matched
                </p>
              </div>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedCategoryIds([])}
                aria-label="Clear selected services"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </Button>
              <Button
                type="button"
                variant="consultancy"
                size="sm"
                className="flex-1 sm:flex-none"
                onClick={() => scrollToId("consultancy-form")}
              >
                Get Free Quote
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
