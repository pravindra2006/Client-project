import * as React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  ConsultancyConfigSettings,
  ConsultancySection,
  ConsultancyServiceItem,
  ConsultancyVendorCategory,
  PackageDto,
  VendorTeaserDto,
} from "@devashish/shared";
import { fetchPackagesDirectory } from "@/api/packages";
import {
  ConsultancyCategoryIcon,
  getCategoryOptionLabel,
  PackagePlanCard,
} from "@/components/consultancy";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  SectionHeader,
  SelectField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { ConsultancyIntakeForm } from "./ConsultancyIntakeForm";

const DEFAULT_BENEFITS = [
  "Direct phone & WhatsApp links per city",
  "Verified Instagram & YouTube marketing handles",
  "Bamboo sticks, charcoal, premix & box printers",
  "CSV export & 1-on-1 sourcing support",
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

function ActionButton({
  label,
  href,
  variant = "primary",
  className,
}: {
  label: string;
  href?: string;
  variant?: "primary" | "outline" | "consultancy";
  className?: string;
}) {
  const target = href?.trim() || "#plans";
  const isAnchorOrExternal =
    target.startsWith("#") ||
    target.startsWith("http://") ||
    target.startsWith("https://");

  if (isAnchorOrExternal) {
    return (
      <Button asChild variant={variant} size="lg" className={className}>
        <a
          href={target}
          target={target.startsWith("http") ? "_blank" : undefined}
          rel={target.startsWith("http") ? "noopener noreferrer" : undefined}
        >
          {label}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </Button>
    );
  }

  return (
    <Button asChild variant={variant} size="lg" className={className}>
      <Link to={target}>
        {label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </Button>
  );
}

export function ConsultancyLandingPage() {
  const [selectedCity, setSelectedCity] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState("");
  const [serviceCatFilter, setServiceCatFilter] = React.useState("");
  const [selectedFormServices, setSelectedFormServices] = React.useState<
    string[]
  >([]);
  const [openFaqId, setOpenFaqId] = React.useState<string | null>(null);

  const { data, loading, error } = useAsyncData(
    () => fetchPackagesDirectory(),
    [],
  );

  const packages: PackageDto[] = data?.data.packages ?? [];
  const cfg: ConsultancyConfigSettings = data?.data.consultancyConfig ?? {};
  const cities = data?.data.directoryPreview?.cities ?? [];
  const categoriesFromVendors = data?.data.directoryPreview?.categories ?? [];
  const teasers: VendorTeaserDto[] = data?.data.directoryPreview?.teasers ?? [];
  const configured = Boolean(data?.meta?.configured) && !error;

  const visibleVendorCategories: ConsultancyVendorCategory[] = React.useMemo(
    () =>
      [...(cfg.vendorCategories ?? [])]
        .filter((c) => c.isVisible !== false)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [cfg.vendorCategories],
  );

  const visibleServices: ConsultancyServiceItem[] = React.useMemo(
    () =>
      [...(cfg.services ?? [])]
        .filter((s) => s.isVisible !== false)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [cfg.services],
  );

  const sections: ConsultancySection[] = React.useMemo(() => {
    if (Array.isArray(cfg.sections)) {
      return [...cfg.sections]
        .filter((s) => s.isVisible !== false)
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return [];
  }, [cfg.sections]);

  const rowLimit = Math.max(1, Math.min(20, cfg.previewRowLimit ?? 6));
  const visibleSamples = teasers
    .filter((t) => {
      if (selectedCity && t.city !== selectedCity) return false;
      if (selectedCategory && t.category !== selectedCategory) return false;
      return true;
    })
    .slice(0, rowLimit);

  const benefits =
    cfg.benefitsList && cfg.benefitsList.length > 0
      ? cfg.benefitsList
      : DEFAULT_BENEFITS;

  function toggleCategoryInForm(cat: ConsultancyVendorCategory) {
    const label = getCategoryOptionLabel(cat);
    setSelectedFormServices((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label],
    );
    const formEl = document.getElementById("consultancy-form");
    if (formEl) {
      formEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function toggleServiceInForm(srv: ConsultancyServiceItem) {
    setSelectedFormServices((prev) =>
      prev.includes(srv.title)
        ? prev.filter((x) => x !== srv.title)
        : [...prev, srv.title],
    );
    const formEl = document.getElementById("consultancy-form");
    if (formEl) {
      formEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function filterLedgerByCategory(categoryName: string) {
    setSelectedCategory(categoryName);
    const el = document.getElementById("directory-preview");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function countVendorsForCategory(catName: string): number {
    const target = catName.trim().toLowerCase();
    return teasers.filter((t) => t.category.trim().toLowerCase() === target)
      .length;
  }

  const hasFormSection = sections.some((s) => s.type === "consultancy_form");
  const hasLedgerSection = sections.some((s) => s.type === "directory_ledger");

  return (
    <main className="pb-14">
      {sections.length === 0 && !loading ? (
        <div className="mx-auto max-w-4xl px-4 py-16">
          <EmptyState
            icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
            title="Consultancy sections are hidden or unconfigured"
            description="Open Admin Panel → Consultancy → Page Builder to add or show sections."
          />
        </div>
      ) : null}

      {sections.map((section) => {
        if (section.type === "hero") {
          const isDark = section.tone === "indigo";
          return (
            <section
              key={section.id}
              className={
                isDark
                  ? "border-b border-indigo/20 bg-indigo text-surface"
                  : `${toneClasses(section.tone)} border-b border-border-subtle`
              }
            >
              <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-7 space-y-5">
                    {section.eyebrow ? (
                      <p
                        className={`eyebrow-label ${
                          isDark ? "text-champagne-soft" : "text-indigo"
                        }`}
                      >
                        {section.eyebrow}
                      </p>
                    ) : null}
                    <h1
                      className={`font-serif text-4xl font-semibold leading-tight sm:text-5xl ${
                        isDark ? "text-surface" : "text-charcoal"
                      }`}
                    >
                      {section.title}
                    </h1>
                    {section.subtitle ? (
                      <p
                        className={`max-w-xl text-base leading-relaxed ${
                          isDark ? "text-surface/85" : "text-muted"
                        }`}
                      >
                        {section.subtitle}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-3 pt-2">
                      {section.primaryCtaLabel ? (
                        <ActionButton
                          label={section.primaryCtaLabel}
                          href={section.primaryCtaHref}
                          variant={isDark ? "primary" : "consultancy"}
                        />
                      ) : null}
                      {section.secondaryCtaLabel ? (
                        <ActionButton
                          label={section.secondaryCtaLabel}
                          href={section.secondaryCtaHref}
                          variant="outline"
                          className={
                            isDark
                              ? "border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-indigo"
                              : ""
                          }
                        />
                      ) : null}
                    </div>
                  </div>

                  {benefits.length > 0 ? (
                    <div
                      className={`lg:col-span-5 border-t lg:border-t-0 lg:border-l pt-6 lg:pt-0 lg:pl-8 space-y-4 ${
                        isDark ? "border-surface/20" : "border-border-subtle"
                      }`}
                    >
                      <p
                        className={`eyebrow-label ${
                          isDark ? "text-champagne-soft" : "text-champagne"
                        }`}
                      >
                        {cfg.benefitsHeading ??
                          "Included With Active Membership"}
                      </p>
                      <ul
                        className={`divide-y text-sm ${
                          isDark
                            ? "divide-surface/15 text-surface/90"
                            : "divide-border-subtle text-charcoal"
                        }`}
                      >
                        {benefits.map((line, i) => (
                          <li key={i} className="py-2.5 flex items-start gap-2">
                            <Check
                              className={`h-4 w-4 shrink-0 mt-0.5 ${
                                isDark ? "text-champagne-soft" : "text-indigo"
                              }`}
                              aria-hidden="true"
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
            </section>
          );
        }

        if (section.type === "vendor_categories") {
          const cols = section.categoryDisplay?.columns ?? 3;
          const gridCls =
            cols === 2
              ? "md:grid-cols-2"
              : cols === 4
                ? "md:grid-cols-2 lg:grid-cols-4"
                : "md:grid-cols-2 lg:grid-cols-3";

          return (
            <section
              key={section.id}
              id="vendor-categories"
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
                <SectionHeader
                  eyebrow={section.eyebrow}
                  title={section.title}
                  description={section.subtitle}
                  tone="indigo"
                />

                {visibleVendorCategories.length === 0 ? (
                  <EmptyState
                    title="No vendor categories configured yet"
                    description="Add vendor & service categories from Admin Panel."
                  />
                ) : (
                  <div className={`grid grid-cols-1 gap-5 ${gridCls}`}>
                    {visibleVendorCategories.map((cat) => {
                      const optLabel = getCategoryOptionLabel(cat);
                      const isCheckedInForm =
                        selectedFormServices.includes(optLabel);
                      const vendorCount = countVendorsForCategory(cat.name);

                      return (
                        <Card
                          key={cat.id}
                          className={`card-hover-lift flex flex-col justify-between bg-surface ${
                            isCheckedInForm
                              ? "border-indigo ring-1 ring-indigo/30"
                              : ""
                          }`}
                        >
                          <CardContent className="p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-indigo/10 text-indigo">
                                <ConsultancyCategoryIcon icon={cat.icon} />
                              </span>
                              <div className="flex flex-wrap gap-1.5 justify-end">
                                {cat.badge ? (
                                  <Badge variant="champagne">{cat.badge}</Badge>
                                ) : null}
                                {cat.priceLabel ? (
                                  <Badge variant="indigo">
                                    {cat.priceLabel}
                                  </Badge>
                                ) : null}
                                {section.categoryDisplay?.showVendorCounts !==
                                  false && vendorCount > 0 ? (
                                  <Badge variant="outline">
                                    {vendorCount} Verified
                                  </Badge>
                                ) : null}
                              </div>
                            </div>

                            <div className="space-y-1">
                              <h3 className="font-serif text-xl font-semibold text-charcoal">
                                {cat.shortTag || cat.name}
                              </h3>
                              {cat.shortTag && cat.shortTag !== cat.name ? (
                                <p className="text-xs font-medium text-indigo">
                                  {cat.name}
                                </p>
                              ) : null}
                              {cat.turnaround ? (
                                <p className="text-xs font-mono text-muted">
                                  Timeline: {cat.turnaround}
                                </p>
                              ) : null}
                              {cat.description ? (
                                <p className="text-xs text-muted leading-relaxed pt-1">
                                  {cat.description}
                                </p>
                              ) : null}
                            </div>

                            {section.categoryDisplay?.showHighlights !==
                              false &&
                            cat.highlights &&
                            cat.highlights.length > 0 ? (
                              <ul className="space-y-1 border-t border-border-subtle pt-2.5 text-xs text-charcoal">
                                {cat.highlights.map((h, hIdx) => (
                                  <li
                                    key={hIdx}
                                    className="flex items-start gap-1.5"
                                  >
                                    <Check
                                      className="h-3.5 w-3.5 text-indigo shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{h}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </CardContent>

                          {(section.categoryDisplay?.showSelectAction !==
                            false &&
                            hasFormSection) ||
                          (hasLedgerSection && vendorCount > 0) ? (
                            <div className="flex flex-wrap gap-2 border-t border-border-subtle px-5 py-3 bg-ivory/50">
                              {section.categoryDisplay?.showSelectAction !==
                                false && hasFormSection ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={
                                    isCheckedInForm ? "consultancy" : "outline"
                                  }
                                  onClick={() => toggleCategoryInForm(cat)}
                                >
                                  {isCheckedInForm ? (
                                    <Check
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Plus
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {isCheckedInForm
                                    ? "Added to Checklist"
                                    : "Select Service"}
                                </Button>
                              ) : null}
                              {hasLedgerSection && vendorCount > 0 ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    filterLedgerByCategory(cat.name)
                                  }
                                >
                                  Preview ({vendorCount})
                                </Button>
                              ) : null}
                            </div>
                          ) : null}
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (section.type === "services_catalog") {
          const serviceCategories = Array.from(
            new Set(visibleServices.map((s) => s.category)),
          );
          const filteredServices = visibleServices.filter((s) =>
            serviceCatFilter ? s.category === serviceCatFilter : true,
          );

          return (
            <section
              key={section.id}
              id="consultancy-services"
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
                <SectionHeader
                  eyebrow={section.eyebrow}
                  title={section.title}
                  description={section.subtitle}
                  tone="indigo"
                />

                {serviceCategories.length > 1 ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setServiceCatFilter("")}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        serviceCatFilter === ""
                          ? "border-indigo bg-indigo text-surface"
                          : "border-border-subtle bg-surface text-charcoal hover:border-champagne"
                      }`}
                    >
                      All Services ({visibleServices.length})
                    </button>
                    {serviceCategories.map((catName) => {
                      const active = serviceCatFilter === catName;
                      return (
                        <button
                          key={catName}
                          type="button"
                          onClick={() =>
                            setServiceCatFilter(active ? "" : catName)
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "border-indigo bg-indigo text-surface"
                              : "border-border-subtle bg-surface text-charcoal hover:border-champagne"
                          }`}
                        >
                          {catName}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {filteredServices.length === 0 ? (
                  <EmptyState
                    title="No services listed yet"
                    description="Use Admin Panel → Consultancy → Add New Service to add services."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {filteredServices.map((srv) => {
                      const selected = selectedFormServices.includes(srv.title);
                      return (
                        <Card
                          key={srv.id}
                          className={`card-hover-lift flex flex-col justify-between bg-surface ${
                            selected
                              ? "border-indigo ring-1 ring-indigo/30"
                              : ""
                          }`}
                        >
                          <CardContent className="p-5 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-indigo/10 text-indigo">
                                <ConsultancyCategoryIcon icon={srv.icon} />
                              </span>
                              <div className="flex flex-wrap gap-1.5 justify-end">
                                {srv.badge ? (
                                  <Badge variant="champagne">{srv.badge}</Badge>
                                ) : null}
                                {srv.priceLabel ? (
                                  <Badge variant="outline">
                                    {srv.priceLabel}
                                  </Badge>
                                ) : null}
                              </div>
                            </div>

                            <div className="space-y-1">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo">
                                {srv.category}
                              </p>
                              <h3 className="font-serif text-xl font-semibold text-charcoal">
                                {srv.title}
                              </h3>
                              {srv.turnaround ? (
                                <p className="text-xs font-mono text-muted">
                                  Timeline: {srv.turnaround}
                                </p>
                              ) : null}
                              {srv.description ? (
                                <p className="text-xs text-muted leading-relaxed pt-1">
                                  {srv.description}
                                </p>
                              ) : null}
                            </div>

                            {srv.deliverables && srv.deliverables.length > 0 ? (
                              <ul className="space-y-1 border-t border-border-subtle pt-2.5 text-xs text-charcoal">
                                {srv.deliverables.map((d, dIdx) => (
                                  <li
                                    key={dIdx}
                                    className="flex items-start gap-1.5"
                                  >
                                    <Check
                                      className="h-3.5 w-3.5 text-indigo shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{d}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </CardContent>

                          {hasFormSection ? (
                            <div className="border-t border-border-subtle px-5 py-3 bg-ivory/50">
                              <Button
                                type="button"
                                size="sm"
                                className="w-full"
                                variant={selected ? "consultancy" : "outline"}
                                onClick={() => toggleServiceInForm(srv)}
                              >
                                {selected ? (
                                  <Check
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                {selected
                                  ? "Added to Checklist"
                                  : srv.ctaLabel || "Select Service"}
                              </Button>
                            </div>
                          ) : null}
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          );
        }

        if (section.type === "consultancy_form") {
          return (
            <section
              key={section.id}
              id="consultancy-form"
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
                <SectionHeader
                  eyebrow={cfg.formConfig?.eyebrow ?? section.eyebrow}
                  title={cfg.formConfig?.heading ?? section.title}
                  description={cfg.formConfig?.description ?? section.subtitle}
                  tone="indigo"
                />
                <ConsultancyIntakeForm
                  config={cfg}
                  selectedCategories={selectedFormServices}
                  onSyncSelectedCategories={setSelectedFormServices}
                />
              </div>
            </section>
          );
        }

        if (section.type === "directory_ledger") {
          const cols = section.ledgerColumns ?? {};
          const showCityFilter = cols.showCityFilter !== false;
          const showCategoryFilter = cols.showCategoryFilter !== false;
          const mergedFilterCategories = Array.from(
            new Set([
              ...visibleVendorCategories.map((c) => c.name),
              ...categoriesFromVendors,
            ]),
          ).sort();

          return (
            <section
              key={section.id}
              id="directory-preview"
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
                <SectionHeader
                  eyebrow={section.eyebrow ?? cfg.ledgerEyebrow}
                  title={
                    section.title ||
                    (cfg.ledgerHeading ?? "City Coverage Preview")
                  }
                  description={section.subtitle}
                  tone="indigo"
                  className="border-b border-border-subtle pb-4"
                  actions={
                    <div className="flex flex-wrap gap-2">
                      {showCityFilter && cities.length > 0 ? (
                        <SelectField
                          ariaLabel="Filter preview by city"
                          value={selectedCity}
                          onValueChange={setSelectedCity}
                          className="sm:w-48"
                          options={[
                            {
                              value: "",
                              label: `${cfg.cityFilterAllLabel ?? "All Cities"} (${cities.length})`,
                            },
                            ...cities.map((c) => ({ value: c, label: c })),
                          ]}
                        />
                      ) : null}
                      {showCategoryFilter &&
                      mergedFilterCategories.length > 0 ? (
                        <SelectField
                          ariaLabel="Filter preview by vendor type"
                          value={selectedCategory}
                          onValueChange={setSelectedCategory}
                          className="sm:w-56"
                          options={[
                            {
                              value: "",
                              label: `${cfg.categoryFilterAllLabel ?? "All Vendor Types"} (${mergedFilterCategories.length})`,
                            },
                            ...mergedFilterCategories.map((c) => ({
                              value: c,
                              label: c,
                            })),
                          ]}
                        />
                      ) : null}
                    </div>
                  }
                />

                <Table>
                  <TableHeader>
                    <TableRow>
                      {cols.showCity !== false ? (
                        <TableHead>City</TableHead>
                      ) : null}
                      {cols.showCategory !== false ? (
                        <TableHead>Supply Category</TableHead>
                      ) : null}
                      {cols.showSpecialty !== false ? (
                        <TableHead className="hidden md:table-cell">
                          Specialty
                        </TableHead>
                      ) : null}
                      {cols.showContact !== false ? (
                        <TableHead>Direct Phone / Social</TableHead>
                      ) : null}
                      {cols.showVerifiedBadge ? (
                        <TableHead>Status</TableHead>
                      ) : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleSamples.map((t) => (
                      <TableRow key={t.id}>
                        {cols.showCity !== false ? (
                          <TableCell className="font-semibold text-charcoal whitespace-nowrap">
                            {t.city}
                          </TableCell>
                        ) : null}
                        {cols.showCategory !== false ? (
                          <TableCell>{t.category}</TableCell>
                        ) : null}
                        {cols.showSpecialty !== false ? (
                          <TableCell className="hidden md:table-cell text-muted">
                            {t.specialtySummary}
                          </TableCell>
                        ) : null}
                        {cols.showContact !== false ? (
                          <TableCell>
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted whitespace-nowrap">
                              <Lock
                                className="h-3.5 w-3.5 text-champagne shrink-0"
                                aria-hidden="true"
                              />
                              {t.lockedPhonePreview} &bull;{" "}
                              {cfg.lockedContactLabel ?? "Members Only"}
                            </span>
                          </TableCell>
                        ) : null}
                        {cols.showVerifiedBadge ? (
                          <TableCell>
                            <Badge variant="success">
                              <ShieldCheck
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              Verified
                            </Badge>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>
          );
        }

        if (section.type === "checklist") {
          const visibleItems = (section.items ?? []).filter(
            (i) => i.isVisible !== false,
          );
          if (visibleItems.length === 0) return null;

          return (
            <section
              key={section.id}
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
                <SectionHeader
                  eyebrow={section.eyebrow}
                  title={section.title}
                  description={section.subtitle}
                  tone="indigo"
                />
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {visibleItems.map((item) => (
                    <Card key={item.id} className="bg-surface">
                      <CardContent className="p-5 space-y-2.5">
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

        if (section.type === "faq") {
          const visibleFaqs = (section.faqs ?? []).filter(
            (f) => f.isVisible !== false,
          );
          if (visibleFaqs.length === 0) return null;

          return (
            <section
              key={section.id}
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
                <SectionHeader
                  eyebrow={section.eyebrow}
                  title={section.title}
                  description={section.subtitle}
                  tone="indigo"
                />
                <div className="space-y-3">
                  {visibleFaqs.map((fq) => {
                    const isOpen = openFaqId === fq.id;
                    return (
                      <Card key={fq.id} className="bg-surface">
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? null : fq.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-3 p-4 text-left cursor-pointer"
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

        if (section.type === "rich_text" || section.type === "cta_banner") {
          const isDark = section.tone === "indigo";
          return (
            <section
              key={section.id}
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-4">
                {section.eyebrow ? (
                  <p
                    className={`eyebrow-label ${
                      isDark ? "text-champagne-soft" : "text-indigo"
                    }`}
                  >
                    {section.eyebrow}
                  </p>
                ) : null}
                <h2
                  className={`font-serif text-3xl font-semibold ${
                    isDark ? "text-surface" : "text-charcoal"
                  }`}
                >
                  {section.title}
                </h2>
                {section.subtitle ? (
                  <p
                    className={`text-sm leading-relaxed ${
                      isDark ? "text-surface/85" : "text-muted"
                    }`}
                  >
                    {section.subtitle}
                  </p>
                ) : null}
                {section.body ? (
                  <p
                    className={`whitespace-pre-line text-sm leading-relaxed ${
                      isDark ? "text-surface/90" : "text-charcoal"
                    }`}
                  >
                    {section.body}
                  </p>
                ) : null}
                {section.primaryCtaLabel || section.secondaryCtaLabel ? (
                  <div className="flex flex-wrap gap-3 pt-2">
                    {section.primaryCtaLabel ? (
                      <ActionButton
                        label={section.primaryCtaLabel}
                        href={section.primaryCtaHref}
                        variant={isDark ? "primary" : "consultancy"}
                      />
                    ) : null}
                    {section.secondaryCtaLabel ? (
                      <ActionButton
                        label={section.secondaryCtaLabel}
                        href={section.secondaryCtaHref}
                        variant="outline"
                        className={
                          isDark
                            ? "border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-indigo"
                            : ""
                        }
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            </section>
          );
        }

        if (section.type === "plans") {
          return (
            <section
              key={section.id}
              id="plans"
              className={`${toneClasses(section.tone)} py-14`}
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
                <SectionHeader
                  eyebrow={section.eyebrow ?? cfg.plansEyebrow}
                  title={
                    section.title ||
                    (cfg.plansHeading ?? "Choose Your Directory Subscription")
                  }
                  description={section.subtitle}
                />

                {loading ? (
                  <CardSkeletonGrid count={3} />
                ) : !configured || packages.length === 0 ? (
                  <EmptyState
                    icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
                    title="Membership plans coming soon"
                    description="Subscription plans will be available shortly. Contact our desk for details."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    {packages.map((pkg) => (
                      <PackagePlanCard
                        key={pkg.id}
                        pkg={pkg}
                        footerAction={
                          <Button
                            asChild
                            variant={pkg.isFeatured ? "consultancy" : "outline"}
                            className="w-full"
                          >
                            <Link to="/consultancy/packages">
                              Select {pkg.name}
                            </Link>
                          </Button>
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        }

        return null;
      })}
    </main>
  );
}
