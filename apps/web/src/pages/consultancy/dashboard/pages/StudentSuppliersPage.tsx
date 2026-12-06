import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AtSign,
  Bookmark,
  BookmarkCheck,
  Download,
  ExternalLink,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import {
  buildWhatsAppLink,
  toCsv,
  type VendorDirectoryItemDto,
  type VendorShortlistItemDto,
} from "@devashish/shared";
import {
  fetchPortalShortlist,
  removePortalShortlist,
  upsertPortalShortlist,
} from "@/api";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  Input,
  PageHeader,
  SelectField,
} from "@/components/ui";
import {
  fetchLmsSuppliersWithAccess,
  type SupplierDirectoryAccessSummary,
} from "@/api/lms";
import { useAsyncData } from "@/lib/api";
import { useStudentPortalContext } from "@/lib/state";
import { LockedGate } from "../components";

const EMPTY_SUPPLIERS_DATA: {
  suppliers: VendorDirectoryItemDto[];
  accessSummary: SupplierDirectoryAccessSummary;
} = {
  suppliers: [],
  accessSummary: {
    packageName: null,
    bundleLabel: null,
    unlockAllCategories: true,
    lockedCategoryNames: [],
    includeMarketingSocial: true,
    allowCsvExport: true,
  },
};

export function StudentSuppliersPage() {
  const { me, consultancyConfig } = useStudentPortalContext();
  const [searchParams] = useSearchParams();
  const subscribedSuccess = searchParams.get("subscribed") === "1";
  const [cityFilter, setCityFilter] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [search, setSearch] = React.useState("");

  const { data: supplierResp, loading } = useAsyncData<{
    suppliers: VendorDirectoryItemDto[];
    accessSummary: SupplierDirectoryAccessSummary;
  }>(
    () =>
      me.unlocked
        ? fetchLmsSuppliersWithAccess()
        : Promise.resolve(EMPTY_SUPPLIERS_DATA),
    [me.unlocked],
    EMPTY_SUPPLIERS_DATA,
  );
  const suppliers = supplierResp?.suppliers ?? [];
  const accessSummary =
    supplierResp?.accessSummary ?? EMPTY_SUPPLIERS_DATA.accessSummary;
  const { data: shortlistData, reload: reloadShortlist } = useAsyncData<{
    items: VendorShortlistItemDto[];
  }>(
    () =>
      me.unlocked ? fetchPortalShortlist() : Promise.resolve({ items: [] }),
    [me.unlocked],
    { items: [] },
  );
  const shortlistedIds = new Set(
    (shortlistData?.items ?? []).map((it) => it.vendorId),
  );

  if (!me.unlocked) {
    return (
      <LockedGate
        title="City-Wise Top Vendor Directory & Social Handles Locked"
        config={consultancyConfig}
      />
    );
  }

  if (loading) {
    return <CardSkeletonGrid count={4} />;
  }

  const vendorList = suppliers;

  const cities = Array.from(
    new Set(
      vendorList.map((s) => s.city).filter((x): x is string => Boolean(x)),
    ),
  ).sort();
  const categories = Array.from(
    new Set([
      ...(consultancyConfig?.vendorCategories ?? [])
        .filter((c) => c.isVisible !== false)
        .map((c) => c.name),
      ...vendorList.map((s) => s.category),
    ]),
  ).sort();

  const filtered = vendorList.filter((s) => {
    if (cityFilter && s.city !== cityFilter) return false;
    if (categoryFilter && s.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.supplierName.toLowerCase().includes(q) ||
        (s.city ?? "").toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.supplySpecialty ?? "").toLowerCase().includes(q) ||
        (s.instagramHandle ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  function downloadCsv() {
    const csv = toCsv(
      [
        "Vendor Name",
        "Category",
        "City",
        "State",
        "Contact Person",
        "Phone",
        "WhatsApp",
        "Instagram",
        "YouTube",
        "Website",
        "Specialty",
        "MOQ & Notes",
      ],
      filtered.map((v) => [
        v.supplierName,
        v.category,
        v.city,
        v.state,
        v.contactPerson,
        v.phone,
        v.whatsappNumber,
        v.instagramHandle,
        v.youtubeHandle,
        v.websiteUrl,
        v.supplySpecialty,
        v.moqNotes,
      ]),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devashish-verified-vendors.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={accessSummary.bundleLabel ?? "Unlocked Subscriber Access"}
        title="Verified Vendors & Direct Contacts"
        tone="indigo"
        actions={
          accessSummary.allowCsvExport &&
          consultancyConfig?.enableCsvExport !== false ? (
            <Button variant="outline" size="sm" onClick={downloadCsv}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV ({filtered.length})
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link to="/consultancy/packages">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Upgrade for CSV &amp; More
              </Link>
            </Button>
          )
        }
      />

      {subscribedSuccess ? (
        <Alert variant="success" title="Membership Unlocked">
          Your payment has been verified and your bundle vendors are now active.
        </Alert>
      ) : null}

      {accessSummary.lockedCategoryNames.length > 0 ? (
        <Alert variant="info" title="More Categories Available in Higher Plans">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              Upgrade your bundle to unlock:{" "}
              <strong>{accessSummary.lockedCategoryNames.join(", ")}</strong>
              {!accessSummary.includeMarketingSocial
                ? " + Social & Website Handles"
                : ""}
              .
            </span>
            <Link
              to="/consultancy/packages"
              className="font-semibold underline text-indigo"
            >
              View Upgrade Options
            </Link>
          </div>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-3 surface-card p-4 md:grid-cols-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search vendor, city, or social handle"
            placeholder="Search vendor, city, or @handle..."
            className="pl-9"
          />
        </div>
        <SelectField
          ariaLabel="Filter vendors by city"
          value={cityFilter}
          onValueChange={setCityFilter}
          options={[
            { value: "", label: `All Cities (${cities.length})` },
            ...cities.map((c) => ({ value: c, label: c })),
          ]}
        />
        <SelectField
          ariaLabel="Filter vendors by category"
          value={categoryFilter}
          onValueChange={setCategoryFilter}
          options={[
            {
              value: "",
              label: `All Business Categories (${categories.length})`,
            },
            ...categories.map((cat) => ({ value: cat, label: cat })),
          ]}
        />
      </div>

      {categories.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter("")}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              categoryFilter === ""
                ? "border-indigo bg-indigo text-surface"
                : "border-border-subtle bg-surface text-charcoal hover:border-champagne"
            }`}
          >
            All ({vendorList.length})
          </button>
          {categories.map((cat) => {
            const matchedMeta = consultancyConfig?.vendorCategories?.find(
              (vc) => vc.name.toLowerCase() === cat.toLowerCase(),
            );
            const count = vendorList.filter((v) => v.category === cat).length;
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(active ? "" : cat)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-indigo bg-indigo text-surface"
                    : "border-border-subtle bg-surface text-charcoal hover:border-champagne"
                }`}
              >
                {matchedMeta?.shortTag || cat} ({count})
              </button>
            );
          })}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title="No verified vendors match this filter"
          description="Try selecting All Cities or clearing search."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((s) => {
            const igHandle = s.instagramHandle?.replace(/^@/, "");
            const ytHandle = s.youtubeHandle?.replace(/^@/, "");
            const waUrl = buildWhatsAppLink(s.whatsappNumber || s.phone, {
              skipDefaultGreeting: true,
              customMessage: `Hello ${s.supplierName}, connecting via Devashish B2B Vendor Directory.`,
            });

            return (
              <Card key={s.id} className="card-hover-lift bg-surface">
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="indigo">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {s.city ?? "India"}
                      {s.state ? `, ${s.state}` : ""}
                    </Badge>
                    <Badge variant="success">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Verified Vendor
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-champagne">
                      {s.category}
                    </p>
                    <h2 className="font-serif text-xl font-semibold text-charcoal">
                      {s.supplierName}
                    </h2>
                    {s.contactPerson ? (
                      <p className="text-xs text-muted">
                        Contact: <strong>{s.contactPerson}</strong>
                      </p>
                    ) : null}
                  </div>

                  {s.supplySpecialty ? (
                    <p className="text-xs text-charcoal leading-relaxed">
                      {s.supplySpecialty}
                    </p>
                  ) : null}

                  {s.moqNotes ? (
                    <p className="rounded bg-ivory px-2.5 py-1.5 font-mono text-xs text-muted">
                      {s.moqNotes}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border-subtle">
                    {s.phone ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={`tel:${s.phone}`}>
                          <Phone
                            className="h-3.5 w-3.5 text-indigo"
                            aria-hidden="true"
                          />
                          {s.phone}
                        </a>
                      </Button>
                    ) : null}
                    {waUrl ? (
                      <Button asChild variant="consultancy" size="sm">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          WhatsApp
                        </a>
                      </Button>
                    ) : null}
                    {igHandle ? (
                      <Button asChild variant="outline" size="sm">
                        <a
                          href={`https://instagram.com/${igHandle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <AtSign
                            className="h-3.5 w-3.5 text-champagne"
                            aria-hidden="true"
                          />
                          {igHandle}
                        </a>
                      </Button>
                    ) : null}
                    {ytHandle ? (
                      <Button asChild variant="outline" size="sm">
                        <a
                          href={`https://youtube.com/@${ytHandle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Youtube
                            className="h-3.5 w-3.5 text-locked"
                            aria-hidden="true"
                          />
                          @{ytHandle}
                        </a>
                      </Button>
                    ) : null}
                    {s.websiteUrl ? (
                      <Button asChild variant="ghost" size="sm">
                        <a
                          href={s.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Website
                        </a>
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant={shortlistedIds.has(s.id) ? "primary" : "outline"}
                      onClick={async () => {
                        if (shortlistedIds.has(s.id)) {
                          await removePortalShortlist(s.id);
                        } else {
                          await upsertPortalShortlist({ vendorId: s.id });
                        }
                        await reloadShortlist();
                      }}
                    >
                      {shortlistedIds.has(s.id) ? (
                        <BookmarkCheck
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {shortlistedIds.has(s.id) ? "Shortlisted" : "Shortlist"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
