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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatInr, getFriendlyErrorMessage } from "@/lib/utils";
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

  return (
    <main className={showTray ? "pb-24" : "pb-12"}>
      {bootstrap?.isPreviewDraft ? (
        <div className="bg-champagne text-surface px-4 py-2 text-center text-xs font-semibold">
          Admin Draft Preview Mode — Unpublished changes shown below.
        </div>
      ) : null}

      {/* 1. CLEAN HERO */}
      {heroSection !== undefined || !loading ? (
        <section className="border-b border-indigo/20 bg-indigo text-surface">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-4">
                <p className="eyebrow-label text-champagne-soft">
                  {heroSection?.eyebrow ??
                    "Zero-to-End Fragrance Business Ecosystem"}
                </p>
                <h1 className="font-serif text-3xl font-semibold leading-tight text-surface sm:text-5xl">
                  {heroSection?.title ??
                    "Verified Suppliers & Turnkey Business Consultancy"}
                </h1>
                <p className="max-w-xl text-sm sm:text-base text-surface/85 leading-relaxed">
                  {heroSection?.subtitle ??
                    "Pick your required business services, choose a zero-to-end supplier bundle, or request a free custom consultation."}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="min-h-[44px]"
                    onClick={() => scrollToId("plans")}
                  >
                    See 3 Business Bundles
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="min-h-[44px] border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-indigo"
                    onClick={() => scrollToId("consultancy-form")}
                  >
                    Free Custom Quote
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-surface/20 pt-5 lg:pt-0 lg:pl-8 space-y-2.5">
                <p className="eyebrow-label text-champagne-soft">
                  {bootstrap?.benefitsHeading ??
                    "Included With Active Membership"}
                </p>
                <ul className="space-y-2 text-sm text-surface/90">
                  {(bootstrap?.benefitsList ?? [])
                    .slice(0, 4)
                    .map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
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

      {/* 2. SERVICES SELECTOR */}
      <section
        id="step-1-selector"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-5"
      >
        <SectionHeader
          eyebrow="Step 1 • Select What You Need"
          title="Select Services & Vendor Categories"
          description="Click any service you need for your factory or brand to preview matching suppliers and attach it to your quote."
          tone="indigo"
        />

        {loading ? (
          <CardSkeletonGrid count={6} />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No service categories configured"
            description="Add services from Admin Studio to display them here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const selected = selectedCategoryIds.includes(cat.id);
              return (
                <Card
                  key={cat.id}
                  className={`flex flex-col justify-between bg-surface transition-all ${
                    selected
                      ? "border-indigo ring-2 ring-indigo/25"
                      : "border-border-subtle hover:border-indigo/40"
                  }`}
                >
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-indigo/10 text-indigo">
                          <ConsultancyCategoryIcon icon={cat.icon} />
                        </span>
                        <h2 className="font-serif text-lg font-semibold text-charcoal leading-tight">
                          {cat.shortTag || cat.name}
                        </h2>
                      </div>
                      <Badge variant="indigo">
                        {cat.verifiedVendorCount} Verified
                      </Badge>
                    </div>
                    {cat.description ? (
                      <p className="text-xs text-muted leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>
                    ) : null}
                  </CardContent>

                  <div className="border-t border-border-subtle px-4 py-2.5 bg-ivory/60">
                    <Button
                      type="button"
                      size="sm"
                      className="w-full min-h-[38px]"
                      variant={selected ? "consultancy" : "outline"}
                      onClick={() => toggleCategory(cat)}
                    >
                      {selected ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {selected ? "Added to Plan" : "Add to Plan"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* MASKED DIRECTORY LEDGER PREVIEW (Distinct Table Format - No Duplicate Card Grid) */}
        <div
          id="step-2-preview"
          className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4 mt-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo">
                Live Directory Preview ({matchData?.totalMatched ?? 0} Verified)
              </p>
              <p className="text-xs text-muted">
                Direct phone numbers, WhatsApp links &amp; social handles unlock
                inside your active bundle portal.
              </p>
            </div>
            <div className="w-full sm:w-52">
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
            <p className="text-xs text-muted py-4">Matching suppliers...</p>
          ) : !matchData || matchData.vendors.length === 0 ? (
            <div className="py-4 text-center space-y-3">
              <p className="text-sm font-medium text-charcoal">
                No verified suppliers found for this filter yet.
              </p>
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Verified Supplier / Agency</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Specialty</TableHead>
                  <TableHead>Direct Contact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {matchData.vendors.slice(0, 6).map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium text-charcoal">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck
                          className="h-3.5 w-3.5 text-success shrink-0"
                          aria-hidden="true"
                        />
                        {v.displayName}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {v.city}
                        {v.state ? `, ${v.state}` : ""}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px]">
                        {v.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted max-w-xs truncate">
                      {v.specialty}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted">
                      <span className="inline-flex items-center gap-1 text-champagne font-medium">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Bundle Members
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </section>

      {/* 3. THREE COMPLETE PRICING BUNDLES (JITNA PAISA UTNA ACCESS) */}
      {packages.length > 0 ? (
        <section
          id="plans"
          className="border-y border-border-subtle bg-surface py-12"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
            <SectionHeader
              eyebrow="Step 2 • Transparent Bundle Tiers"
              title="Complete Business Bundles — Pay for the Access Level You Need"
              description="Even our starter bundle unlocks 100% zero-to-end Agarbatti manufacturing suppliers (Perfume, Bamboo Sticks, Premix, Coating, Packaging & Machinery). Upgrade only when you want D2C branding agencies, social handles, CSV export, and export partners."
              tone="indigo"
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
                      variant={pkg.isFeatured ? "consultancy" : "primary"}
                      className="w-full min-h-[44px]"
                      onClick={() =>
                        void trackConsultancyEvent({
                          eventName: "checkout_started",
                          metadataJson: { packageSlug: pkg.slug },
                        })
                      }
                    >
                      <Link to={`/consultancy/packages?plan=${pkg.slug}`}>
                        Unlock Bundle — {formatInr(pkg.priceInr)}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  }
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 4. FREE CUSTOM QUOTE + OPTIONAL NAVIGATOR */}
      <section
        id="consultancy-form"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-6"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <Card className="lg:col-span-8 bg-surface border-indigo/20">
            <CardContent className="p-6 space-y-4">
              <div className="space-y-1">
                <Badge variant="champagne">Step 3 • Free Custom Quote</Badge>
                <h2 className="font-serif text-2xl font-semibold text-charcoal">
                  {formConfig?.heading ?? "Request a Custom Consultancy Quote"}
                </h2>
                <p className="text-xs text-muted">
                  {formConfig?.description ??
                    "Submit your selected services and requirements. Our team will share verified supplier options and help you choose the right bundle."}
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
                    <h3 className="font-serif text-xl font-semibold text-charcoal">
                      {formConfig?.successHeading ??
                        "Consultancy Quote Request Logged"}
                    </h3>
                    <p className="text-xs text-muted">
                      {formConfig?.successMessage ??
                        "Our advisory desk has received your request and will reach out shortly."}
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

                  <div className="rounded-md border border-border-subtle bg-ivory p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-charcoal">
                      Selected Services ({selectedCategories.length})
                    </p>
                    {selectedCategories.length === 0 ? (
                      <p className="text-xs text-muted">
                        Optional: Pick categories in Step 1 or submit a general
                        consultancy request.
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

          <div className="lg:col-span-4 space-y-4">
            <BusinessNavigatorWidget
              categories={categories}
              initialSelectedIds={selectedCategoryIds}
            />
          </div>
        </div>
      </section>

      {/* 5. OPTIONAL FAQ / CMS NOTES */}
      {extraSections.map((sec) => {
        if (sec.type === "faq") {
          const faqs = (sec.faqs ?? []).filter((f) => f.isVisible !== false);
          if (!faqs.length) return null;
          return (
            <section key={sec.id} className={`${toneClasses(sec.tone)} py-10`}>
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-5">
                <SectionHeader
                  eyebrow={sec.eyebrow}
                  title={sec.title}
                  description={sec.subtitle}
                  tone="indigo"
                />
                <div className="space-y-2.5">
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
          <section key={sec.id} className={`${toneClasses(sec.tone)} py-10`}>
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
          <div className="mx-auto max-w-6xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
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
                className="min-h-[38px]"
                onClick={() => setSelectedCategoryIds([])}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </Button>
              <Button
                type="button"
                variant="consultancy"
                size="sm"
                className="min-h-[38px]"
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
