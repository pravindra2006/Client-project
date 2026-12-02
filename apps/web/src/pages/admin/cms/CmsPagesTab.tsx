import * as React from "react";
import { Plus, Save, Trash2, X } from "lucide-react";
import { slugify, type CmsPageDto } from "@devashish/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  SelectField,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/ui";
import { CMS_INFO_PAGE_OPTIONS } from "./cms-presets";

const CUSTOM_PAGE_VALUE = "__custom_page__";

export function CmsPagesTab({
  pages,
  onPutCms,
  onDeleteCms,
}: {
  pages: CmsPageDto[];
  onPutCms: (
    payload: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onDeleteCms: (entity: string, id: string, label: string) => Promise<void>;
}) {
  const [selectedPreset, setSelectedPreset] = React.useState("about");
  const [pageSlug, setPageSlug] = React.useState("about");
  const [pageTitle, setPageTitle] = React.useState(
    "About Devashish Perfumery House",
  );
  const [pageHeadline, setPageHeadline] = React.useState("");
  const [pageBody, setPageBody] = React.useState("");
  const [highlights, setHighlights] = React.useState<string[]>([]);
  const [pageStatus, setPageStatus] = React.useState<"published" | "draft">(
    "published",
  );
  const [isEditingExisting, setIsEditingExisting] = React.useState(false);

  function resetForm() {
    setSelectedPreset("about");
    setPageSlug("about");
    setPageTitle("About Devashish Perfumery House");
    setPageHeadline("");
    setPageBody("");
    setHighlights([]);
    setPageStatus("published");
    setIsEditingExisting(false);
  }

  function handlePresetChange(next: string) {
    setSelectedPreset(next);
    if (next === CUSTOM_PAGE_VALUE) {
      setPageSlug("");
      setPageTitle("");
      setPageHeadline("");
      setPageBody("");
      setHighlights([]);
      return;
    }
    const existing = pages.find((p) => p.slug === next);
    if (existing) {
      loadPageIntoForm(existing);
      return;
    }
    const presetMeta = CMS_INFO_PAGE_OPTIONS.find((o) => o.value === next);
    setPageSlug(next);
    setPageTitle(presetMeta?.defaultTitle ?? "");
    setPageHeadline("");
    setPageBody("");
    setHighlights([]);
    setPageStatus("published");
    setIsEditingExisting(false);
  }

  function loadPageIntoForm(pg: CmsPageDto) {
    const presetMatch = CMS_INFO_PAGE_OPTIONS.some((o) => o.value === pg.slug);
    setSelectedPreset(presetMatch ? pg.slug : CUSTOM_PAGE_VALUE);
    setPageSlug(pg.slug);
    setPageTitle(pg.title);
    setPageHeadline(
      typeof pg.contentJson?.headline === "string"
        ? pg.contentJson.headline
        : "",
    );
    setPageBody(
      typeof pg.contentJson?.body === "string" ? pg.contentJson.body : "",
    );
    setHighlights(
      Array.isArray(pg.contentJson?.highlights)
        ? pg.contentJson.highlights.filter(
            (x): x is string => typeof x === "string",
          )
        : [],
    );
    setPageStatus(pg.isPublished ? "published" : "draft");
    setIsEditingExisting(true);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {isEditingExisting
              ? `Edit Website Page (/${pageSlug})`
              : "Create or Update Website Information Page"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField
              label="Which Page to Edit"
              htmlFor="pg-preset"
              hint="Choose a website page from the list"
            >
              <SelectField
                id="pg-preset"
                value={selectedPreset}
                onValueChange={handlePresetChange}
                options={[
                  ...CMS_INFO_PAGE_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  })),
                  {
                    value: CUSTOM_PAGE_VALUE,
                    label: "Other / Custom Page Link...",
                  },
                ]}
              />
            </FormField>

            <FormField label="Page Title" htmlFor="pg-title">
              <Input
                id="pg-title"
                placeholder="e.g. About Devashish Perfumery House"
                value={pageTitle}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setPageTitle(nextTitle);
                  if (
                    selectedPreset === CUSTOM_PAGE_VALUE &&
                    !isEditingExisting
                  ) {
                    setPageSlug(slugify(nextTitle));
                  }
                }}
              />
            </FormField>

            <FormField label="Visibility Status" htmlFor="pg-status">
              <SelectField
                id="pg-status"
                value={pageStatus}
                onValueChange={(v) =>
                  setPageStatus(v === "draft" ? "draft" : "published")
                }
                options={[
                  { value: "published", label: "Visible on Website" },
                  { value: "draft", label: "Hidden (Draft)" },
                ]}
              />
            </FormField>
          </div>

          {selectedPreset === CUSTOM_PAGE_VALUE ? (
            <FormField
              label="Page Web Address"
              htmlFor="pg-slug"
              hint="Auto-generated from title (letters and hyphens only)"
            >
              <Input
                id="pg-slug"
                placeholder="e.g. export-compliance"
                value={pageSlug}
                onChange={(e) => setPageSlug(slugify(e.target.value))}
              />
            </FormField>
          ) : null}

          <FormField label="Main Page Headline" htmlFor="pg-head">
            <Input
              id="pg-head"
              placeholder="Headline displayed prominently at the top of the page"
              value={pageHeadline}
              onChange={(e) => setPageHeadline(e.target.value)}
            />
          </FormField>

          <FormField label="Introduction / Description" htmlFor="pg-body">
            <Textarea
              id="pg-body"
              rows={4}
              placeholder="Describe your company story, quality standards, or wholesale services..."
              value={pageBody}
              onChange={(e) => setPageBody(e.target.value)}
            />
          </FormField>

          <div className="space-y-2 rounded-lg border border-border-subtle bg-champagne-soft/25 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Key Highlights / Feature Cards ({highlights.length})
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHighlights([...highlights, ""])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Highlight Card
              </Button>
            </div>
            {highlights.length === 0 ? (
              <p className="text-xs text-muted">
                Optional short cards shown below the page header (for example:
                &ldquo;20+ Years Experience&rdquo;, &ldquo;Direct Factory
                Pricing&rdquo;).
              </p>
            ) : (
              <div className="space-y-2">
                {highlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      aria-label={`Highlight card ${idx + 1}`}
                      placeholder="Highlight text..."
                      value={item}
                      onChange={(e) => {
                        const next = [...highlights];
                        next[idx] = e.target.value;
                        setHighlights(next);
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove highlight"
                      className="text-muted hover:text-locked shrink-0"
                      onClick={() =>
                        setHighlights(highlights.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={async () => {
                const ok = await onPutCms(
                  {
                    entity: "cms_page",
                    slug: pageSlug,
                    vertical: "main",
                    title: pageTitle,
                    contentJson: {
                      headline: pageHeadline,
                      body: pageBody,
                      highlights: highlights
                        .map((h) => h.trim())
                        .filter(Boolean),
                    },
                    isPublished: pageStatus === "published",
                  },
                  `Saved "${pageTitle || pageSlug}" page.`,
                );
                if (ok) resetForm();
              }}
            >
              <Save className="h-4 w-4" aria-hidden="true" /> Save Page
            </Button>
            {isEditingExisting ? (
              <Button variant="outline" onClick={resetForm}>
                <X className="h-4 w-4" aria-hidden="true" /> Cancel Edit
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Web Link</TableHead>
            <TableHead>Page Title</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pages.map((pg) => (
            <TableRow key={pg.id}>
              <TableCell className="font-mono text-xs">/{pg.slug}</TableCell>
              <TableCell className="font-semibold">{pg.title}</TableCell>
              <TableCell>
                <StatusBadge
                  status={pg.isPublished ? "published" : "draft"}
                  label={pg.isPublished ? "Visible" : "Hidden"}
                />
              </TableCell>
              <TableCell className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => loadPageIntoForm(pg)}
                >
                  Edit
                </Button>
                <Button
                  variant="locked"
                  size="sm"
                  aria-label={`Delete page ${pg.title}`}
                  onClick={() =>
                    void onDeleteCms("cms_pages", pg.id, "Information page")
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
