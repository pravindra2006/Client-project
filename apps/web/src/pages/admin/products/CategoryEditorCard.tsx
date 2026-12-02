import { Save, Trash2 } from "lucide-react";
import { slugify, type CategoryDto } from "@devashish/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
} from "@/components/ui";

export function CategoryEditorCard({
  categories,
  name,
  slug,
  onNameChange,
  onSlugChange,
  onSave,
  onEditCategory,
  onDeleteCategory,
}: {
  categories: CategoryDto[];
  name: string;
  slug: string;
  onNameChange: (value: string) => void;
  onSlugChange: (value: string) => void;
  onSave: () => void;
  onEditCategory: (category: CategoryDto) => void;
  onDeleteCategory: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Product Categories</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Category Name" htmlFor="ac-name">
            <Input
              id="ac-name"
              placeholder="e.g. Agarbatti Fragrances"
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                onNameChange(next);
                onSlugChange(slugify(next));
              }}
            />
          </FormField>
          <FormField
            label="Category Link Name"
            htmlFor="ac-slug"
            hint="Auto-filled from category name"
          >
            <Input
              id="ac-slug"
              placeholder="e.g. agarbatti-fragrances"
              value={slug}
              onChange={(e) => onSlugChange(slugify(e.target.value))}
            />
          </FormField>
        </div>

        <Button
          variant="primary"
          disabled={!name.trim() || !slug.trim()}
          onClick={onSave}
        >
          <Save className="h-4 w-4" aria-hidden="true" /> Save Category
        </Button>

        {categories.length > 0 ? (
          <div className="space-y-2 border-t border-border-subtle pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Existing Categories ({categories.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-champagne-soft/30 px-2.5 py-1 text-xs"
                >
                  <button
                    type="button"
                    className="font-medium text-charcoal hover:text-champagne cursor-pointer"
                    onClick={() => onEditCategory(cat)}
                  >
                    {cat.name}
                  </button>
                  <Badge variant="default" className="text-[10px] px-1.5 py-0">
                    /{cat.slug}
                  </Badge>
                  <button
                    type="button"
                    aria-label={`Delete category ${cat.name}`}
                    className="text-muted hover:text-locked cursor-pointer ml-0.5"
                    onClick={() => onDeleteCategory(cat.id)}
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
