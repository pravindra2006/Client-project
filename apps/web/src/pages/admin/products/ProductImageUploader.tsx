import * as React from "react";
import { Upload } from "lucide-react";
import { Input } from "@/components/ui";

export function ProductImageUploader({
  imageUrl,
  productName,
  uploading,
  statusMessage,
  onImageUrlChange,
  onUploadFile,
}: {
  imageUrl: string;
  productName: string;
  uploading: boolean;
  statusMessage: string | null;
  onImageUrlChange: (url: string) => void;
  onUploadFile: (file: File) => void;
}) {
  const [imgDims, setImgDims] = React.useState<string | null>(null);

  return (
    <div className="rounded-lg border border-dashed border-champagne/60 bg-champagne-soft/30 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-charcoal">
            Product Photo (Square or 4:5 Portrait supported)
          </p>
          <p className="text-xs text-muted">
            Upload JPG, PNG, WebP, or AVIF up to 10 MB.
          </p>
        </div>
        <label className="inline-flex items-center gap-1.5 rounded-md bg-champagne px-3 py-1.5 text-xs font-semibold text-surface hover:bg-champagne-hover cursor-pointer">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {uploading ? "Uploading..." : "Upload Photo"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={uploading}
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadFile(f);
            }}
          />
        </label>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-border-subtle bg-frame p-1">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={productName || "Preview"}
              className="h-full w-full object-contain"
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight) {
                  const r = img.naturalWidth / img.naturalHeight;
                  const label =
                    Math.abs(r - 1) < 0.06
                      ? "1:1 Square"
                      : Math.abs(r - 0.8) < 0.06
                        ? "4:5 Portrait"
                        : `${img.naturalWidth}×${img.naturalHeight}`;
                  setImgDims(
                    `${img.naturalWidth}×${img.naturalHeight} (${label})`,
                  );
                }
              }}
            />
          ) : null}
        </div>
        <div className="flex-1 space-y-1.5">
          {imgDims ? (
            <p className="text-xs text-muted">Photo size: {imgDims}</p>
          ) : null}
          {statusMessage ? (
            <p className="text-xs font-medium text-success">{statusMessage}</p>
          ) : null}
          <details className="text-xs text-muted">
            <summary className="cursor-pointer font-medium hover:text-charcoal">
              Use existing image path or URL
            </summary>
            <div className="pt-1.5">
              <Input
                aria-label="Product photo URL"
                placeholder="/images/products/woody-oudh.webp"
                value={imageUrl}
                onChange={(e) => {
                  onImageUrlChange(e.target.value);
                  setImgDims(null);
                }}
              />
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
