import { RotateCcw, Search } from "lucide-react";
import type { CategoryDto } from "@devashish/shared";
import { Button, Input, SelectField } from "@/components/ui";

export function ProductFiltersBar({
  queryInput,
  onQueryInputChange,
  onSearchSubmit,
  categoryValue,
  familyValue,
  industryValue,
  sortValue,
  categories,
  families,
  industries,
  hasActiveParams,
  onUpdateParam,
  onReset,
}: {
  queryInput: string;
  onQueryInputChange: (v: string) => void;
  onSearchSubmit: () => void;
  categoryValue: string;
  familyValue: string;
  industryValue: string;
  sortValue: string;
  categories: CategoryDto[];
  families: string[];
  industries: string[];
  hasActiveParams: boolean;
  onUpdateParam: (key: string, value: string) => void;
  onReset: () => void;
}) {
  return (
    <div className="surface-card p-5 space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit();
        }}
        className="flex flex-col gap-3 md:flex-row"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={queryInput}
            onChange={(e) => onQueryInputChange(e.target.value)}
            aria-label="Search fragrance name, SKU, or notes"
            placeholder="Search fragrance name, SKU, or notes..."
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="primary">
          Search Catalogue
        </Button>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          ariaLabel="Filter by category"
          value={categoryValue}
          onValueChange={(v) => onUpdateParam("category", v)}
          options={[
            { value: "", label: "All Categories" },
            ...categories.map((c) => ({ value: c.slug, label: c.name })),
          ]}
        />

        <SelectField
          ariaLabel="Filter by fragrance family"
          value={familyValue}
          onValueChange={(v) => onUpdateParam("family", v)}
          options={[
            { value: "", label: "All Fragrance Families" },
            ...families.map((f) => ({ value: f, label: f })),
          ]}
        />

        <SelectField
          ariaLabel="Filter by industry"
          value={industryValue}
          onValueChange={(v) => onUpdateParam("industry", v)}
          options={[
            { value: "", label: "All Industries" },
            ...industries.map((ind) => ({ value: ind, label: ind })),
          ]}
        />

        <SelectField
          ariaLabel="Sort products"
          value={sortValue}
          onValueChange={(v) => onUpdateParam("sort", v)}
          options={[
            { value: "featured", label: "Featured First" },
            { value: "name_asc", label: "Name (A–Z)" },
            { value: "name_desc", label: "Name (Z–A)" },
            { value: "price_asc", label: "Rate: Low to High" },
            { value: "price_desc", label: "Rate: High to Low" },
            { value: "newest", label: "Newest Formulations" },
          ]}
        />
      </div>

      {hasActiveParams ? (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-champagne hover:underline cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset Filters
        </button>
      ) : null}
    </div>
  );
}
