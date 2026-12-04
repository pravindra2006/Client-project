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
import type { ConsultancyIconKey } from "@devashish/shared";

const ICON_MAP: Record<ConsultancyIconKey, LucideIcon> = {
  sparkles: Sparkles,
  package: Package,
  layers: Layers,
  leaf: Leaf,
  share2: Share2,
  globe: Globe,
  cog: Cog,
  shield: ShieldCheck,
  briefcase: Briefcase,
  palette: Palette,
  truck: Truck,
  megaphone: Megaphone,
};

export function ConsultancyCategoryIcon({
  icon,
  className = "h-5 w-5",
}: {
  icon?: ConsultancyIconKey | string;
  className?: string;
}) {
  const IconComp = (icon && ICON_MAP[icon as ConsultancyIconKey]) || Briefcase;
  return <IconComp className={className} aria-hidden="true" />;
}
