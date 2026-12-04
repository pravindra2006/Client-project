import {
  Briefcase,
  Cog,
  Globe,
  Layers,
  Leaf,
  Megaphone,
  Package,
  Palette,
  Share2,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type {
  ConsultancyConfigSettings,
  ConsultancyFormField,
  ConsultancyFormOption,
  ConsultancyIconKey,
  ConsultancyServiceItem,
  ConsultancyVendorCategory,
} from "@devashish/shared";

export const CONSULTANCY_ICON_OPTIONS: Array<{
  value: ConsultancyIconKey;
  label: string;
  Icon: LucideIcon;
}> = [
  { value: "sparkles", label: "Sparkles (Perfumery)", Icon: Sparkles },
  { value: "package", label: "Package (Boxes & Pouches)", Icon: Package },
  { value: "layers", label: "Layers (Coating & Dipping)", Icon: Layers },
  { value: "leaf", label: "Leaf (Bamboo & Raw)", Icon: Leaf },
  { value: "share2", label: "Share (Social Media)", Icon: Share2 },
  { value: "globe", label: "Globe (Website & Tech)", Icon: Globe },
  { value: "cog", label: "Cog (Machinery)", Icon: Cog },
  { value: "shield", label: "Shield (GST & Compliance)", Icon: ShieldCheck },
  { value: "briefcase", label: "Briefcase (Consultancy)", Icon: Briefcase },
  { value: "palette", label: "Palette (Design & Branding)", Icon: Palette },
  { value: "truck", label: "Truck (Premix & Logistics)", Icon: Truck },
  { value: "megaphone", label: "Megaphone (Marketing & Ads)", Icon: Megaphone },
];

export function getCategoryOptionLabel(cat: ConsultancyVendorCategory): string {
  return cat.shortTag ? `${cat.shortTag} (${cat.name})` : cat.name;
}

export function makeConsultancyUid(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function reorderList<T extends { sortOrder?: number }>(
  items: T[],
  index: number,
  direction: -1 | 1,
): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  const [moved] = copy.splice(index, 1);
  if (!moved) return items;
  copy.splice(target, 0, moved);
  return copy.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
}

export function getSortedVisibleCategories(
  cfg: ConsultancyConfigSettings,
): ConsultancyVendorCategory[] {
  return [...(cfg.vendorCategories ?? [])]
    .filter((c) => c.isVisible !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Resolves effective visible options for a dynamic form field, optionally
 * merging active Vendor Categories when `syncVendorCategories` is enabled.
 */
export function resolveEffectiveFieldOptions(
  field: ConsultancyFormField,
  vendorCategories: ConsultancyVendorCategory[],
  services: ConsultancyServiceItem[] = [],
): ConsultancyFormOption[] {
  const manualOptions = [...(field.options ?? [])]
    .filter((o) => o.isVisible !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (!field.syncVendorCategories) {
    return manualOptions;
  }

  const categoryOptions: ConsultancyFormOption[] = [...vendorCategories]
    .filter((c) => c.isVisible !== false && c.addToFormChecklist !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c, idx) => ({
      id: `catopt-${c.id}`,
      label: c.shortTag ? `${c.shortTag} (${c.name})` : c.name,
      description: c.priceLabel
        ? `${c.priceLabel} • ${c.description}`
        : c.description,
      isVisible: true,
      sortOrder: idx + 1,
    }));

  const seenLabels = new Set(categoryOptions.map((o) => o.label.toLowerCase()));

  const serviceOptions: ConsultancyFormOption[] = [...services]
    .filter((s) => s.isVisible !== false && s.addToFormChecklist !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((s) => !seenLabels.has(s.title.toLowerCase()))
    .map((s, idx) => {
      seenLabels.add(s.title.toLowerCase());
      return {
        id: `srvopt-${s.id}`,
        label: s.title,
        description: s.priceLabel
          ? `${s.category} • ${s.priceLabel}`
          : s.category,
        isVisible: true,
        sortOrder: 50 + idx,
      };
    });

  const extraManual = manualOptions.filter(
    (o) => !seenLabels.has(o.label.toLowerCase()),
  );

  return [...categoryOptions, ...serviceOptions, ...extraManual];
}
