import { Building2 } from "lucide-react";
import { fetchCmsPage, type CmsPagePayload } from "@/api/cms";
import {
  Card,
  CardContent,
  CardSkeletonGrid,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";

export function CmsDynamicPage({
  slug,
  eyebrow,
  fallbackTitle,
}: {
  slug: string;
  eyebrow: string;
  fallbackTitle: string;
}) {
  const { data, loading } = useAsyncData<CmsPagePayload>(
    () => fetchCmsPage(slug),
    [slug],
  );

  if (loading) {
    return (
      <main className="section-container py-12">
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
    ? pageContent.highlights.filter((x): x is string => typeof x === "string")
    : [];
  const listItems = Array.isArray(sectionContent.items)
    ? sectionContent.items
    : Array.isArray(sectionContent.steps)
      ? sectionContent.steps
      : [];

  return (
    <main className="section-container py-12 space-y-10">
      <PageHeader
        eyebrow={eyebrow}
        title={data?.page?.title ?? fallbackTitle}
        description={
          [pageHeadline, pageBody].filter(Boolean).join(" — ") || undefined
        }
        className="border-b border-border-subtle pb-6"
      />

      {!data?.configured ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
          title={`${fallbackTitle} information coming soon`}
          description="We are currently updating details for this section. Please check back shortly or contact our desk."
        />
      ) : slug === "gallery" ? (
        gallery.length === 0 ? (
          <EmptyState
            title="Gallery photos coming soon"
            description="Factory and product showcase photographs will appear here shortly."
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
              title="Page information coming soon"
              description="Details for this section are currently being updated."
            />
          ) : null}
        </div>
      )}
    </main>
  );
}
