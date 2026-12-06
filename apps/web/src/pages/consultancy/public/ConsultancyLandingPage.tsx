import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type ConsultancyBootstrapData,
  type ConsultancyLeadDto,
  type ConsultancySection,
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
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  FormField,
  Input,
  SectionHeader,
  SelectField,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { formatInr, getFriendlyErrorMessage } from "@/lib/utils";
import { BusinessNavigatorWidget } from "./BusinessNavigatorWidget";

const BUSINESS_STAGES = [
  "Starting a New Brand",
  "Existing Manufacturer (Scaling Up)",
  "Wholesale Trader / Distributor",
  "Export & Private Label Buyer",
];

function toneClasses(tone?: ConsultancySection["tone"]): string {
  if (tone === "indigo") {
    return "border-y border-indigo/20 bg-indigo text-surface";
  }
  if (tone === "champagne") {
    return "border-y border-champagne/20 bg-champagne-soft/60 text-charcoal";
  }
  if (tone === "surface") {
    return "border-y border-border-subtle bg-surface text-charcoal";
  }
  return "bg-ivory text-charcoal";
}

export function ConsultancyLandingPage() {
  const [searchParams] = useSearchParams();
  const previewDraft = searchParams.get("preview") === "draft";

  const { data: bootstrap, loading } = useAsyncData<ConsultancyBootstrapData>(
    () => fetchConsultancyBootstrap(previewDraft),
    [previewDraft],
  );

  const [selectedCategoryIds, setSelectedCategoryIds] = React.useState<
    string[]
  >([]);
  const [cityFilter, setCityFilter] = React.useState("");
  const [matchData, setMatchData] = React.useState<MatchPreviewResponse | null>(
    null,
  );
  const [matchLoading, setMatchLoading] = React.useState(false);

  // Track A — Concise Free Consultancy Quote state
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("");
  const [businessStage, setBusinessStage] = React.useState(BUSINESS_STAGES[0]!);
  const [notes, setNotes] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const [submittingLead, setSubmittingLead] = React.useState(false);
  const [leadError, setLeadError] = React.useState<string | null>(null);
  const [createdLead, setCreatedLead] =
    React.useState<ConsultancyLeadDto | null>(null);
  const [openFaqId, setOpenFaqId] = React.useState<string | null>(null);

  React.useEffect(() => {
    void trackConsultancyEvent({ eventName: "consultancy_page_view" });
  }, []);

  const categories: ServiceCategoryDto[] = React.useMemo(
    () => bootstrap?.categories ?? [],
    [bootstrap?.categories],
  );
  const sections: ConsultancySection[] = React.useMemo(
    () => bootstrap?.sections ?? [],
    [bootstrap?.sections],
  );
  const packages = bootstrap?.packages ?? [];
  const formConfig = bootstrap?.formConfig;

  const selectedCategories = React.useMemo(
    () => categories.filter((c) => selectedCategoryIds.includes(c.id)),
    [categories, selectedCategoryIds],
  );

  // Fetch live masked match preview whenever selections or city filter changes
  React.useEffect(() => {
    let active = true;
    setMatchLoading(true);
    fetchConsultancyMatchPreview({
      categoryIds: selectedCategoryIds,
      categoryNames: selectedCategories.map((c) => c.name),
      city: cityFilter || undefined,
    })
      .then((res) => {
        if (!active) return;
        setMatchData(res);
        if (selectedCategoryIds.length > 0) {
          void trackConsultancyEvent({
            eventName: "match_preview_opened",
            city: cityFilter || undefined,
            metadataJson: { matched: res.totalMatched },
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setMatchLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategoryIds, selectedCategories, cityFilter]);

  function toggleCategory(cat: ServiceCategoryDto) {
    setSelectedCategoryIds((prev) => {
      const exists = prev.includes(cat.id);
      void trackConsultancyEvent({
        eventName: exists ? "service_removed" : "service_selected",
        categorySlug: cat.slug,
      });
      return exists ? prev.filter((id) => id !== cat.id) : [...prev, cat.id];
    });
  }

  function scrollToId(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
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
      s.type === "checklist" ||
      s.type === "faq" ||
      s.type === "rich_text" ||
      s.type === "cta_banner",
  );

  const recommended = matchData?.recommendedPackage ?? null;
  const showTray = selectedCategoryIds.length > 0;

  return (
    <main className={showTray ? "pb-28" : "pb-14"}>
      {bootstrap?.isPreviewDraft ? (
        <div className="bg-champagne text-surface px-4 py-2 text-center text-xs font-semibold">
          Admin Draft Preview Mode — Unpublished changes shown below.
        </div>
      ) : null}

      {/* HERO SECTION */}
      {heroSection !== undefined || !loading ? (
        <section className="border-b border-indigo/20 bg-indigo text-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-4">
                <p className="eyebrow-label text-champagne-soft">
                  {heroSection?.eyebrow ??
                    "From Business Idea to Manufacturing to Market"}
                </p>
                <h1 className="font-serif text-4xl font-semibold leading-tight text-surface sm:text-5xl">
                  {heroSection?.title ??
                    "Direct Supplier Contacts & Business Consultancy by City"}
                </h1>
                <p className="max-w-xl text-base text-surface/85 leading-relaxed">
                  {heroSection?.subtitle ??
                    "Select the vendor categories and services your brand needs, preview verified Indian suppliers instantly, and choose between a free custom quote or full directory access."}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="min-h-[44px]"
                    onClick={() => scrollToId("step-1-selector")}
                  >
                    {heroSection?.primaryCtaLabel ??
                      "Select Services & Build Plan"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="min-h-[44px] border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-indigo"
                  >
                    <Link to="/consultancy/dashboard">
                      Subscriber Workspace
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-surface/20 pt-6 lg:pt-0 lg:pl-8 space-y-3">
                <p className="eyebrow-label text-champagne-soft">
                  {bootstrap?.benefitsHeading ??
                    "Included in the Fragrance Ecosystem"}
                </p>
                <ul className="divide-y divide-surface/15 text-sm text-surface/90">
                  {(bootstrap?.benefitsList ?? []).map((line, i) => (
                    <li key={i} className="py-2 flex items-start gap-2">
                      <Check
                        className="h-4 w-4 shrink-0 mt-0.5 text-champagne-soft"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* STEP 1 — SERVICE SELECTOR */}
      <section
        id="step-1-selector"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-6"
      >
        <SectionHeader
          eyebrow="Step 1 of 3 • Service Selector"
          title="Select the Services & Suppliers You Need"
          description="Pick one or multiple categories (Perfumery House, Packaging, Coating, Bamboo Sticks, Social Media, Website Developer, Machinery, and more)."
          tone="indigo"
        />

        {loading ? (
          <CardSkeletonGrid count={6} />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No service categories available"
            description="Add and publish categories from Admin Studio."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const selected = selectedCategoryIds.includes(cat.id);
              return (
                <Card
                  key={cat.id}
                  className={`card-hover-lift flex flex-col justify-between bg-surface transition-all ${
                    selected
                      ? "border-indigo ring-2 ring-indigo/25"
                      : "border-border-subtle"
                  }`}
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-indigo/10 text-indigo">
                        <ConsultancyCategoryIcon icon={cat.icon} />
                      </span>
                      <div className="flex flex-wrap gap-1.5 justify-end">
                        {cat.badge ? (
                          <Badge variant="champagne">{cat.badge}</Badge>
                        ) : null}
                        {cat.priceLabel ? (
                          <Badge variant="outline">{cat.priceLabel}</Badge>
                        ) : null}
                        <Badge variant="indigo">
                          {cat.verifiedVendorCount} Verified
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h2 className="font-serif text-xl font-semibold text-charcoal">
                        {cat.shortTag || cat.name}
                      </h2>
                      {cat.shortTag && cat.shortTag !== cat.name ? (
                        <p className="text-xs font-medium text-indigo">
                          {cat.name}
                        </p>
                      ) : null}
                      {cat.turnaround ? (
                        <p className="text-[11px] font-mono text-muted">
                          Timeline: {cat.turnaround}
                        </p>
                      ) : null}
                      {cat.description ? (
                        <p className="text-xs text-muted leading-relaxed pt-1">
                          {cat.description}
                        </p>
                      ) : null}
                    </div>
                  </CardContent>

                  <div className="border-t border-border-subtle px-5 py-3 bg-ivory/60">
                    <Button
                      type="button"
                      size="sm"
                      className="w-full min-h-[44px]"
                      variant={selected ? "consultancy" : "outline"}
                      onClick={() => toggleCategory(cat)}
                    >
                      {selected ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                      {selected ? "Added to Plan" : "Add to Plan"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* STEP 2 — INSTANT MASKED MATCH PREVIEW */}
      <section
        id="step-2-preview"
        className="border-y border-border-subtle bg-surface py-12"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <SectionHeader
            eyebrow="Step 2 of 3 • Instant Match Preview"
            title={
              selectedCategories.length > 0
                ? `${matchData?.totalMatched ?? 0} Verified Suppliers Match Your Selection`
                : `Verified Supplier Directory Preview (${matchData?.totalMatched ?? 0} Active)`
            }
            description="Public preview displays verified suppliers with masked contact info. Subscribe to unlock direct phone, WhatsApp, and social handles."
            tone="indigo"
            actions={
              <div className="w-full sm:w-56">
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
            }
          />

          {matchLoading ? (
            <CardSkeletonGrid count={3} />
          ) : !matchData || matchData.vendors.length === 0 ? (
            <div className="space-y-4">
              <EmptyState
                title="No verified suppliers match this exact filter"
                description="Try clearing the city filter or explore these active categories below."
              />
              {matchData?.alternativeCategories.length ? (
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
                      + {alt.shortTag || alt.name} ({alt.verifiedVendorCount})
                    </Button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matchData.vendors.slice(0, 6).map((v) => (
                <Card key={v.id} className="bg-ivory">
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {v.city}
                        {v.state ? `, ${v.state}` : ""}
                      </Badge>
                      <Badge variant="success">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        Verified
                      </Badge>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-champagne">
                        {v.category}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-charcoal">
                        {v.displayName}
                      </h3>
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                      {v.specialty}
                    </p>
                    {v.moqNotes ? (
                      <p className="rounded bg-surface px-2 py-1 font-mono text-[11px] text-charcoal border border-border-subtle">
                        {v.moqNotes}
                      </p>
                    ) : null}
                    <div className="pt-2 border-t border-border-subtle flex items-center gap-1.5 text-xs font-mono text-muted">
                      <Lock
                        className="h-3.5 w-3.5 text-champagne shrink-0"
                        aria-hidden="true"
                      />
                      <span>Contact Locked &bull; Members Only</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* STEP 3 — DUAL-TRACK CONVERSION */}
      <section
        id="step-3-convert"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8"
      >
        <SectionHeader
          eyebrow="Step 3 of 3 • Choose Your Next Step"
          title="Get a Free Custom Quote or Unlock Full Access Today"
          description="Submit your selected services to our advisory desk, or subscribe for instant vendor contacts and business blueprints."
          tone="indigo"
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* TRACK A — FREE CONSULTANCY QUOTE */}
          <Card className="lg:col-span-7 bg-surface border-indigo/20">
            <CardContent className="p-6 space-y-5">
              <div className="space-y-1">
                <Badge variant="champagne">Track A • Free Quote</Badge>
                <h3 className="font-serif text-2xl font-semibold text-charcoal">
                  {formConfig?.heading ?? "Request a Custom Consultancy Quote"}
                </h3>
                <p className="text-xs text-muted">
                  {formConfig?.description ??
                    "Your selected services are attached automatically. Receive matched vendor options and a callback."}
                </p>
              </div>

              {createdLead ? (
                <div className="rounded-lg border border-success/30 bg-success-soft/40 p-6 space-y-4 text-center">
                  <CheckCircle2
                    className="mx-auto h-10 w-10 text-success"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <Badge variant="success">
                      Reference: {createdLead.referenceCode}
                    </Badge>
                    <h4 className="font-serif text-xl font-semibold text-charcoal">
                      {formConfig?.successHeading ??
                        "Consultancy Quote Request Logged"}
                    </h4>
                    <p className="text-xs text-muted">
                      {formConfig?.successMessage ??
                        "Our advisory desk has received your service selections and will contact you shortly."}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    {(() => {
                      const waUrl = buildWhatsAppLink(
                        formConfig?.whatsappNumber || "+91 75668 06680",
                        {
                          skipDefaultGreeting: true,
                          customMessage: `Namaste, I submitted consultancy request ${createdLead.referenceCode} for: ${createdLead.selections.map((s) => s.categoryName).join(", ") || "Business Consultancy"} (${createdLead.city || "India"}).`,
                        },
                      );
                      return waUrl ? (
                        <Button asChild variant="consultancy" size="sm">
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
                      size="sm"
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
                  className="space-y-4"
                  noValidate
                >
                  {leadError ? (
                    <Alert variant="error">{leadError}</Alert>
                  ) : null}

                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    className="hidden"
                  />

                  <div className="rounded-md border border-border-subtle bg-ivory p-3 space-y-2">
                    <p className="text-xs font-semibold text-charcoal">
                      Selected Services ({selectedCategories.length})
                    </p>
                    {selectedCategories.length === 0 ? (
                      <p className="text-xs text-muted">
                        No services selected yet — pick categories in Step 1 or
                        submit a general advisory request.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedCategories.map((c) => (
                          <Badge key={c.id} variant="indigo">
                            {c.shortTag || c.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField label="Full Name" htmlFor="lead-name" required>
                      <Input
                        id="lead-name"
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
                        placeholder="+91 98..."
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </FormField>
                    <FormField label="City & State" htmlFor="lead-city">
                      <Input
                        id="lead-city"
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
                    label="Specific Requirements (Optional)"
                    htmlFor="lead-notes"
                  >
                    <Input
                      id="lead-notes"
                      placeholder="Target batch quantity, packaging type, or questions..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </FormField>

                  <Button
                    type="submit"
                    variant="consultancy"
                    size="lg"
                    className="w-full min-h-[44px]"
                    isLoading={submittingLead}
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {formConfig?.submitLabel ??
                      "Request Free Consultancy Quote"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* TRACK B — RECOMMENDED DIRECTORY & ACADEMY ACCESS */}
          <Card className="lg:col-span-5 bg-indigo text-surface border-indigo">
            <CardContent className="p-6 flex flex-col justify-between h-full space-y-5">
              <div className="space-y-4">
                <Badge variant="champagne">
                  Track B • Instant Access Recommendation
                </Badge>
                {recommended ? (
                  <>
                    <div>
                      <h3 className="font-serif text-2xl font-semibold text-surface">
                        {recommended.package.name}
                      </h3>
                      <p className="text-xs text-surface/80 mt-1">
                        {recommended.reason}
                      </p>
                    </div>
                    <p className="font-mono text-3xl font-bold text-surface">
                      {formatInr(recommended.package.priceInr)}
                      <span className="text-xs font-normal text-surface/75">
                        {" "}
                        /{" "}
                        {recommended.package.validityDays
                          ? `${recommended.package.validityDays} days`
                          : "Lifetime"}
                      </span>
                    </p>
                    <div className="grid grid-cols-3 gap-2 rounded-md bg-surface/10 p-3 text-center text-xs">
                      <div>
                        <p className="font-mono text-base font-bold">
                          {recommended.eligibleVendorCount}
                        </p>
                        <p className="text-surface/75 text-[11px]">
                          Matched Vendors
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-base font-bold">
                          {recommended.unlockedModuleCount}
                        </p>
                        <p className="text-surface/75 text-[11px]">
                          Study Modules
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-base font-bold">
                          {recommended.package.consultationCredits}
                        </p>
                        <p className="text-surface/75 text-[11px]">
                          1-on-1 Calls
                        </p>
                      </div>
                    </div>
                    <ul className="space-y-1.5 text-xs text-surface/90">
                      {recommended.package.featuresJson.map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check
                            className="h-3.5 w-3.5 shrink-0 mt-0.5 text-champagne-soft"
                            aria-hidden="true"
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-sm text-surface/80">
                    Explore membership plans to unlock full verified supplier
                    contacts, modules, and 1-on-1 advisory sessions.
                  </p>
                )}
              </div>

              <Button
                asChild
                variant="primary"
                size="lg"
                className="w-full min-h-[44px]"
                onClick={() =>
                  void trackConsultancyEvent({ eventName: "checkout_started" })
                }
              >
                <Link to="/consultancy/packages">
                  Unlock Full Directory &amp; Academy
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* OPTIONAL 5-STAGE BUSINESS NAVIGATOR */}
      <section
        id="business-navigator"
        className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8"
      >
        <BusinessNavigatorWidget
          categories={categories}
          initialSelectedIds={selectedCategoryIds}
        />
      </section>

      {/* ALL PLANS OVERVIEW */}
      {packages.length > 0 ? (
        <section
          id="plans"
          className="border-t border-border-subtle bg-surface py-12"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
            <SectionHeader
              eyebrow="Membership Tiers"
              title="Compare All Directory & Academy Subscriptions"
            />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {packages.map((pkg) => (
                <PackagePlanCard
                  key={pkg.id}
                  pkg={pkg}
                  showCreditsMeta
                  footerAction={
                    <Button
                      asChild
                      variant={pkg.isFeatured ? "consultancy" : "outline"}
                      className="w-full min-h-[44px]"
                    >
                      <Link to="/consultancy/packages">Select {pkg.name}</Link>
                    </Button>
                  }
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* PUBLISHED CMS EXTRA SECTIONS (CHECKLIST, FAQ, RICH TEXT, CTA) */}
      {extraSections.map((sec) => {
        if (sec.type === "checklist") {
          const items = (sec.items ?? []).filter((i) => i.isVisible !== false);
          if (!items.length) return null;
          return (
            <section key={sec.id} className={`${toneClasses(sec.tone)} py-12`}>
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
                <SectionHeader
                  eyebrow={sec.eyebrow}
                  title={sec.title}
                  description={sec.subtitle}
                  tone="indigo"
                />
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {items.map((item) => (
                    <Card key={item.id} className="bg-surface">
                      <CardContent className="p-5 space-y-2">
                        {item.badge ? (
                          <Badge variant="indigo">{item.badge}</Badge>
                        ) : null}
                        <h3 className="font-serif text-xl font-semibold text-charcoal">
                          {item.title}
                        </h3>
                        {item.description ? (
                          <p className="text-xs text-muted leading-relaxed">
                            {item.description}
                          </p>
                        ) : null}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (sec.type === "faq") {
          const faqs = (sec.faqs ?? []).filter((f) => f.isVisible !== false);
          if (!faqs.length) return null;
          return (
            <section key={sec.id} className={`${toneClasses(sec.tone)} py-12`}>
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
                <SectionHeader
                  eyebrow={sec.eyebrow}
                  title={sec.title}
                  description={sec.subtitle}
                  tone="indigo"
                />
                <div className="space-y-3">
                  {faqs.map((fq) => {
                    const isOpen = openFaqId === fq.id;
                    return (
                      <Card key={fq.id} className="bg-surface">
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? null : fq.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-3 p-4 text-left cursor-pointer min-h-[44px]"
                        >
                          <span className="font-semibold text-sm text-charcoal">
                            {fq.question}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                              isOpen ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen ? (
                          <div className="border-t border-border-subtle px-4 py-3 text-xs text-muted leading-relaxed">
                            {fq.answer}
                          </div>
                        ) : null}
                      </Card>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        return (
          <section key={sec.id} className={`${toneClasses(sec.tone)} py-12`}>
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-3">
              {sec.eyebrow ? (
                <p className="eyebrow-label text-champagne">{sec.eyebrow}</p>
              ) : null}
              <h2 className="font-serif text-3xl font-semibold">{sec.title}</h2>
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

      {/* STICKY SELECTED-SERVICES TRAY */}
      {showTray ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-indigo/20 bg-surface/95 backdrop-blur-md shadow-lg">
          <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="indigo">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {selectedCategoryIds.length} Selected
              </Badge>
              <span className="text-xs font-medium text-charcoal">
                {matchData?.totalMatched ?? 0} verified suppliers matched
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[40px]"
                onClick={() => setSelectedCategoryIds([])}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </Button>
              <Button
                type="button"
                variant="consultancy"
                size="sm"
                className="min-h-[40px]"
                onClick={() => scrollToId("step-2-preview")}
              >
                Continue to Matches &amp; Quote
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
