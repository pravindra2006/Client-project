import { Save, X } from "lucide-react";
import {
  slugify,
  type CategoryDto,
  type ProductStatus,
} from "@devashish/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  SelectField,
  Textarea,
} from "@/components/ui";
import { computeGstPrices, formatInr } from "@/lib/utils";
import {
  FRAGRANCE_FAMILY_PRESETS,
  INDUSTRY_PRESETS,
  MOQ_PRESETS,
  PRODUCT_STATUS_OPTIONS,
} from "./catalog-presets";
import { ProductImageUploader } from "./ProductImageUploader";

const CUSTOM_VALUE = "__custom__";

export interface ProductFormValues {
  isEditing: boolean;
  categoryId: string;
  name: string;
  slug: string;
  sku: string;
  fragranceFamily: string;
  industries: string[];
  shortDescription: string;
  price: string;
  moq: string;
  imageUrl: string;
  isFeatured: boolean;
  status: ProductStatus;
}

export function ProductEditorCard({
  categories,
  values,
  uploadingImg,
  imgStatus,
  onChange,
  onUploadImage,
  onSave,
  onReset,
}: {
  categories: CategoryDto[];
  values: ProductFormValues;
  uploadingImg: boolean;
  imgStatus: string | null;
  onChange: (patch: Partial<ProductFormValues>) => void;
  onUploadImage: (file: File) => void;
  onSave: () => void;
  onReset: () => void;
}) {
  const familyIsPreset = FRAGRANCE_FAMILY_PRESETS.includes(
    values.fragranceFamily,
  );
  const moqIsPreset = MOQ_PRESETS.includes(values.moq);
  const gstPreview = computeGstPrices(values.price);

  function toggleIndustry(ind: string) {
    const exists = values.industries.includes(ind);
    onChange({
      industries: exists
        ? values.industries.filter((i) => i !== ind)
        : [...values.industries, ind],
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {values.isEditing
            ? `Edit Product (${values.sku})`
            : "Add or Update Product"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Category" htmlFor="ap-cat">
            <SelectField
              id="ap-cat"
              value={values.categoryId}
              onValueChange={(categoryId) => onChange({ categoryId })}
              options={categories.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </FormField>

          <FormField label="Visibility" htmlFor="ap-status">
            <SelectField
              id="ap-status"
              value={values.status}
              onValueChange={(status) =>
                onChange({ status: status as ProductStatus })
              }
              options={PRODUCT_STATUS_OPTIONS}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Product Name" htmlFor="ap-name">
            <Input
              id="ap-name"
              placeholder="e.g. Royal Mysore Sandal"
              value={values.name}
              onChange={(e) => {
                const name = e.target.value;
                onChange({
                  name,
                  ...(values.isEditing ? {} : { slug: slugify(name) }),
                });
              }}
            />
          </FormField>

          <FormField
            label="Product Code (SKU)"
            htmlFor="ap-sku"
            hint="Unique code used to identify this product"
          >
            <Input
              id="ap-sku"
              placeholder="e.g. DPH-AG-001"
              value={values.sku}
              onChange={(e) => onChange({ sku: e.target.value })}
            />
          </FormField>

          <FormField label="Fragrance Family" htmlFor="ap-fam-select">
            <div className="space-y-2">
              <SelectField
                id="ap-fam-select"
                value={familyIsPreset ? values.fragranceFamily : CUSTOM_VALUE}
                onValueChange={(v) =>
                  onChange({ fragranceFamily: v === CUSTOM_VALUE ? "" : v })
                }
                options={[
                  ...FRAGRANCE_FAMILY_PRESETS.map((f) => ({
                    value: f,
                    label: f,
                  })),
                  { value: CUSTOM_VALUE, label: "Other Fragrance Family..." },
                ]}
              />
              {!familyIsPreset ? (
                <Input
                  aria-label="Custom fragrance family"
                  placeholder="Type fragrance family..."
                  value={values.fragranceFamily}
                  onChange={(e) =>
                    onChange({ fragranceFamily: e.target.value })
                  }
                />
              ) : null}
            </div>
          </FormField>

          <FormField label="Minimum Order (MOQ)" htmlFor="ap-moq-select">
            <div className="space-y-2">
              <SelectField
                id="ap-moq-select"
                value={moqIsPreset ? values.moq : CUSTOM_VALUE}
                onValueChange={(v) =>
                  onChange({ moq: v === CUSTOM_VALUE ? "" : v })
                }
                options={[
                  ...MOQ_PRESETS.map((m) => ({ value: m, label: m })),
                  { value: CUSTOM_VALUE, label: "Custom MOQ..." },
                ]}
              />
              {!moqIsPreset ? (
                <Input
                  aria-label="Custom minimum order quantity"
                  placeholder="e.g. Minimum order quantity 15 Kg"
                  value={values.moq}
                  onChange={(e) => onChange({ moq: e.target.value })}
                />
              ) : null}
            </div>
          </FormField>

          <FormField
            label="Wholesale Rate (INR/Kg, Excl. GST)"
            htmlFor="ap-price"
            hint={
              gstPreview
                ? `Customer view with 18% GST: ${formatInr(gstPreview.inclGst)}/Kg`
                : "Leave 0 or empty for quote-only rate"
            }
          >
            <Input
              id="ap-price"
              type="number"
              min={0}
              value={values.price}
              onChange={(e) => onChange({ price: e.target.value })}
            />
          </FormField>

          <FormField
            label="Product Web Link"
            htmlFor="ap-slug"
            hint="Auto-generated from product name"
          >
            <Input
              id="ap-slug"
              value={values.slug}
              onChange={(e) => onChange({ slug: slugify(e.target.value) })}
            />
          </FormField>
        </div>

        <FormField label="Short Product Summary" htmlFor="ap-short">
          <Textarea
            id="ap-short"
            rows={2}
            placeholder="Brief aroma profile and recommended dosage..."
            value={values.shortDescription}
            onChange={(e) => onChange({ shortDescription: e.target.value })}
          />
        </FormField>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Suitable Industries
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {INDUSTRY_PRESETS.map((ind) => (
              <label
                key={ind}
                className="inline-flex items-center gap-2 text-xs text-charcoal cursor-pointer"
              >
                <Checkbox
                  checked={values.industries.includes(ind)}
                  onChange={() => toggleIndustry(ind)}
                />
                <span>{ind}</span>
              </label>
            ))}
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <Checkbox
            checked={values.isFeatured}
            onChange={(e) => onChange({ isFeatured: e.target.checked })}
          />
          Show in Featured Homepage Products
        </label>

        <ProductImageUploader
          imageUrl={values.imageUrl}
          productName={values.name}
          uploading={uploadingImg}
          statusMessage={imgStatus}
          onImageUrlChange={(imageUrl) => onChange({ imageUrl })}
          onUploadFile={onUploadImage}
        />

        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            disabled={!values.name.trim() || !values.sku.trim()}
            onClick={onSave}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {values.isEditing
              ? "Save Product Changes"
              : "Save & Publish Product"}
          </Button>
          {values.isEditing ? (
            <Button variant="outline" onClick={onReset}>
              <X className="h-4 w-4" aria-hidden="true" /> Cancel Edit
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
