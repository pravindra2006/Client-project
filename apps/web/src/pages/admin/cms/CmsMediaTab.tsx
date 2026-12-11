import * as React from "react";
import { Plus, Star, Trash2, Upload } from "lucide-react";
import type { GalleryItemDto, TestimonialDto } from "@devashish/shared";
import { uploadAdminStorageFile } from "@/api/admin";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  SelectField,
  Textarea,
} from "@/components/ui";
import { getFriendlyErrorMessage } from "@/lib/utils";
import { MEDIA_CATEGORY_OPTIONS, REVIEW_RATING_OPTIONS } from "./cms-presets";

export function CmsMediaTab({
  galleryItems,
  testimonials,
  onPutCms,
  onDeleteCms,
  onNotify,
  onError,
}: {
  galleryItems: GalleryItemDto[];
  testimonials: TestimonialDto[];
  onPutCms: (
    payload: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onDeleteCms: (entity: string, id: string, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [galTitle, setGalTitle] = React.useState("");
  const [galAlt, setGalAlt] = React.useState("");
  const [galUrl, setGalUrl] = React.useState("");
  const [galCat, setGalCat] = React.useState("Facility");
  const [uploading, setUploading] = React.useState(false);

  const [revName, setRevName] = React.useState("");
  const [revCompany, setRevCompany] = React.useState("");
  const [revLocation, setRevLocation] = React.useState("");
  const [revRating, setRevRating] = React.useState("5");
  const [revQuote, setRevQuote] = React.useState("");

  async function uploadPhoto(file: File) {
    setUploading(true);
    try {
      const res = await uploadAdminStorageFile(file, "public");
      if (res.publicUrl) {
        setGalUrl(res.publicUrl);
        if (!galTitle) {
          setGalTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
        }
        onNotify("Photo uploaded and ready to publish.");
      }
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Photo upload failed."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Add Photo to Factory Gallery</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-dashed border-champagne/60 bg-champagne-soft/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-charcoal">
                    Upload Image File
                  </p>
                  <p className="text-xs text-muted">
                    JPG, PNG, WebP, or AVIF up to 10 MB
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 rounded-md bg-champagne px-3.5 py-2 text-xs font-semibold text-surface hover:bg-champagne-hover cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploading ? "Uploading..." : "Choose Photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploading}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadPhoto(f);
                    }}
                  />
                </label>
              </div>
              {galUrl ? (
                <img
                  src={galUrl}
                  alt={galAlt || galTitle || "Gallery preview"}
                  className="aspect-video w-full rounded border border-border-subtle object-cover bg-surface"
                />
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Photo Title" htmlFor="gal-title">
                <Input
                  id="gal-title"
                  placeholder="e.g. Palda Blending Line"
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                />
              </FormField>
              <FormField label="Photo Category" htmlFor="gal-cat">
                <SelectField
                  id="gal-cat"
                  value={galCat}
                  onValueChange={setGalCat}
                  options={MEDIA_CATEGORY_OPTIONS}
                />
              </FormField>
            </div>

            <FormField
              label="Photo Caption / Accessibility Text"
              htmlFor="gal-alt"
              hint="Briefly describes the photo"
            >
              <Input
                id="gal-alt"
                placeholder="e.g. Stainless steel compounding drums at Palda unit"
                value={galAlt}
                onChange={(e) => setGalAlt(e.target.value)}
              />
            </FormField>

            <details className="text-xs text-muted">
              <summary className="cursor-pointer font-medium hover:text-charcoal">
                Advanced: Use existing image link instead of uploading
              </summary>
              <div className="pt-2">
                <Input
                  aria-label="External image link"
                  placeholder="/images/... or https://..."
                  value={galUrl}
                  onChange={(e) => setGalUrl(e.target.value)}
                />
              </div>
            </details>

            <Button
              variant="primary"
              disabled={!galTitle.trim() || !galUrl.trim()}
              onClick={async () => {
                const ok = await onPutCms(
                  {
                    entity: "gallery_item",
                    title: galTitle.trim(),
                    altText: galAlt.trim() || galTitle.trim(),
                    mediaUrl: galUrl.trim(),
                    category: galCat,
                    isVisible: true,
                  },
                  "Photo published to gallery.",
                );
                if (ok) {
                  setGalTitle("");
                  setGalAlt("");
                  setGalUrl("");
                }
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Publish Photo
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Add Customer Review / Testimonial</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Customer Name" htmlFor="rev-name">
                <Input
                  id="rev-name"
                  placeholder="e.g. Rajesh Patel"
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                />
              </FormField>
              <FormField label="Rating" htmlFor="rev-rating">
                <SelectField
                  id="rev-rating"
                  value={revRating}
                  onValueChange={setRevRating}
                  options={REVIEW_RATING_OPTIONS}
                />
              </FormField>
              <FormField label="Company Name" htmlFor="rev-company">
                <Input
                  id="rev-company"
                  placeholder="e.g. Shree Agarbatti Works"
                  value={revCompany}
                  onChange={(e) => setRevCompany(e.target.value)}
                />
              </FormField>
              <FormField label="City / State" htmlFor="rev-location">
                <Input
                  id="rev-location"
                  placeholder="e.g. Ahmedabad, Gujarat"
                  value={revLocation}
                  onChange={(e) => setRevLocation(e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Review Message" htmlFor="rev-quote">
              <Textarea
                id="rev-quote"
                rows={4}
                placeholder="Write what the buyer shared about fragrance consistency or service..."
                value={revQuote}
                onChange={(e) => setRevQuote(e.target.value)}
              />
            </FormField>
            <Button
              variant="primary"
              disabled={
                !revName.trim() || !revCompany.trim() || !revQuote.trim()
              }
              onClick={async () => {
                const ok = await onPutCms(
                  {
                    entity: "testimonial",
                    clientName: revName.trim(),
                    companyName: revCompany.trim(),
                    location: revLocation.trim() || null,
                    quote: revQuote.trim(),
                    rating: Number(revRating) || 5,
                    isVisible: true,
                  },
                  "Customer review published.",
                );
                if (ok) {
                  setRevName("");
                  setRevCompany("");
                  setRevLocation("");
                  setRevRating("5");
                  setRevQuote("");
                }
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Publish Review
            </Button>
          </CardContent>
        </Card>
      </div>

      {galleryItems.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-charcoal">
            Published Gallery Photos ({galleryItems.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {galleryItems.map((item) => (
              <Card key={item.id} className="card-hover-lift overflow-hidden">
                <img
                  src={item.mediaUrl}
                  alt={item.altText}
                  className="aspect-video w-full object-cover bg-frame"
                />
                <CardContent className="p-3.5 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-charcoal">
                      {item.title}
                    </p>
                    {item.category ? (
                      <Badge variant="champagne" className="mt-1">
                        {item.category}
                      </Badge>
                    ) : null}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted hover:text-locked shrink-0"
                    aria-label={`Delete photo ${item.title}`}
                    onClick={() =>
                      void onDeleteCms("gallery_items", item.id, "Photo")
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {testimonials.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-charcoal">
            Published Partner Reviews ({testimonials.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {testimonials.map((t) => (
              <Card key={t.id} className="card-hover-lift">
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1 text-champagne">
                      {Array.from({ length: t.rating ?? 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-3.5 w-3.5 fill-champagne"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-charcoal italic">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <p className="text-xs font-semibold text-muted">
                      {t.clientName} &mdash; {t.companyName}
                      {t.location ? ` (${t.location})` : ""}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted hover:text-locked shrink-0"
                    aria-label={`Delete review from ${t.clientName}`}
                    onClick={() =>
                      void onDeleteCms("testimonials", t.id, "Review")
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
