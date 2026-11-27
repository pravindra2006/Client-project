import * as React from "react";
import { useOutletContext } from "react-router-dom";
import { Building2, Clock, Mail, MapPin, Phone } from "lucide-react";
import type {
  CompanyIdentitySettings,
  GalleryItemDto,
} from "@devashish/shared";
import { BulkEnquiryForm } from "@/components/main/bulk-enquiry-form";
import { BankDetailsCard } from "@/components/main/bank-details-card";
import {
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";

interface CmsPagePayload {
  configured: boolean;
  page: { title: string; contentJson: Record<string, unknown> } | null;
  section: { title: string; contentJson: Record<string, unknown> } | null;
  identity: CompanyIdentitySettings;
  galleryItems: GalleryItemDto[];
}

function useCmsPage(slug: string) {
  const [data, setData] = React.useState<CmsPagePayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setLoading(true);
    apiFetch<CmsPagePayload>(`/api/cms/page/${encodeURIComponent(slug)}`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  return { data, loading };
}

export function CmsDynamicPage({
  slug,
  eyebrow,
  fallbackTitle,
}: {
  slug: string;
  eyebrow: string;
  fallbackTitle: string;
}) {
  const { data, loading } = useCmsPage(slug);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12">
        <CardSkeletonGrid count={4} />
      </main>
    );
  }

  const gallery = data?.galleryItems ?? [];
  const pageContent = data?.page?.contentJson ?? {};
  const sectionContent = data?.section?.contentJson ?? {};
  const pageHeadline =
    typeof pageContent.headline === "string" ? pageContent.headline : null;
  const pageBody =
    typeof pageContent.body === "string" ? pageContent.body : null;
  const pageHighlights = Array.isArray(pageContent.highlights)
    ? (pageContent.highlights.filter((x) => typeof x === "string") as string[])
    : [];
  const listItems = Array.isArray(sectionContent.items)
    ? sectionContent.items
    : Array.isArray(sectionContent.steps)
      ? sectionContent.steps
      : [];

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-2 border-b border-border-subtle pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
          {eyebrow}
        </p>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          {data?.page?.title ?? fallbackTitle}
        </h1>
        {pageHeadline ? (
          <p className="text-base font-medium text-charcoal">{pageHeadline}</p>
        ) : null}
        {pageBody ? (
          <p className="max-w-3xl text-sm text-muted leading-relaxed">
            {pageBody}
          </p>
        ) : null}
      </header>

      {!data?.configured ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title={`${fallbackTitle} CMS connection pending`}
          description="Connect Neon PostgreSQL and manage this page dynamically in /admin/cms."
        />
      ) : slug === "gallery" ? (
        gallery.length === 0 ? (
          <EmptyState
            title="No gallery media published yet"
            description="Upload factory and product gallery items in /admin/cms."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((g) => (
              <Card
                key={g.id}
                className="group card-hover-lift overflow-hidden"
              >
                <img
                  src={g.mediaUrl}
                  alt={g.altText}
                  loading="lazy"
                  decoding="async"
                  className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <CardContent className="p-4">
                  <p className="font-serif text-lg font-semibold">{g.title}</p>
                  {g.caption ? (
                    <p className="text-xs text-muted mt-1">{g.caption}</p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-8">
          {pageHighlights.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {pageHighlights.map((item, idx) => (
                <Card key={idx}>
                  <CardContent className="p-5 text-sm font-medium text-charcoal">
                    {item}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
          {listItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {listItems.map((item, idx) => (
                <Card key={idx}>
                  <CardContent className="p-5 font-semibold text-sm">
                    {typeof item === "string"
                      ? item
                      : typeof (item as Record<string, unknown>)?.title ===
                          "string"
                        ? ((item as Record<string, unknown>).title as string)
                        : ""}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : pageHighlights.length === 0 && !pageBody ? (
            <EmptyState
              title="Page content ready to configure"
              description="Edit and publish content blocks for this page in /admin/cms."
            />
          ) : null}
        </div>
      )}
    </main>
  );
}

export function EnquiryPage() {
  const shell = useOutletContext<{
    identity?: CompanyIdentitySettings;
  } | null>();
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-2 border-b border-border-subtle pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
          Wholesale &amp; Bulk Supply
        </p>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Bulk Quotation &amp; Sample Request
        </h1>
      </header>
      <BulkEnquiryForm
        sourcePage="/enquiry"
        whatsappNumber={shell?.identity?.whatsapp}
      />
      <section aria-labelledby="enquiry-bank-heading" className="space-y-4">
        <h2
          id="enquiry-bank-heading"
          className="font-serif text-2xl font-semibold text-charcoal"
        >
          Official Bank Details &amp; Advance Order Policy
        </h2>
        <BankDetailsCard identity={shell?.identity} />
      </section>
    </main>
  );
}

export function ContactPage() {
  const shell = useOutletContext<{
    identity?: CompanyIdentitySettings;
  } | null>();
  const id = shell?.identity ?? {};

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-2 border-b border-border-subtle pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
          Multi-Location B2B Desk
        </p>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Contact {id.business_name ?? "Devashish Perfumery House"}
        </h1>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-4">
          <Card className="bg-champagne-soft/50">
            <CardContent className="p-6 space-y-3 text-sm">
              <h2 className="font-serif text-xl font-semibold">
                Direct Channels
              </h2>
              {id.phone ? (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-champagne" /> {id.phone}
                </p>
              ) : null}
              {id.primary_email ? (
                <p className="flex items-center gap-2 break-all">
                  <Mail className="h-4 w-4 text-champagne" /> {id.primary_email}
                </p>
              ) : null}
              {id.working_hours ? (
                <p className="flex items-center gap-2 text-muted">
                  <Clock className="h-4 w-4 text-champagne" />{" "}
                  {id.working_hours}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 space-y-3 text-xs">
              <h2 className="font-serif text-xl font-semibold">
                Indore Facilities
              </h2>
              {id.palda_address ? (
                <p className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-champagne shrink-0 mt-0.5" />
                  <span>
                    <strong>Palda:</strong> {id.palda_address}
                  </span>
                </p>
              ) : null}
              {id.machal_address ? (
                <p className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-champagne shrink-0 mt-0.5" />
                  <span>
                    <strong>Machal:</strong> {id.machal_address}
                  </span>
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <BulkEnquiryForm sourcePage="/contact" whatsappNumber={id.whatsapp} />
        </div>
      </div>

      <section id="bank-details" className="pt-4 space-y-4">
        <BankDetailsCard identity={id} />
      </section>
    </main>
  );
}
