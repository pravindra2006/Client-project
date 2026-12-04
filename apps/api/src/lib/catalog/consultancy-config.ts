import type {
  ConsultancyConfigSettings,
  VendorTeaserDto,
} from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import { DEFAULT_CONSULTANCY_CONFIG } from "./vendor-directory";

export function mergeConsultancyConfig(
  valueJson: unknown,
): ConsultancyConfigSettings {
  if (!valueJson || typeof valueJson !== "object" || Array.isArray(valueJson)) {
    return structuredClone(DEFAULT_CONSULTANCY_CONFIG);
  }
  const saved = valueJson as Partial<ConsultancyConfigSettings>;
  const base = structuredClone(DEFAULT_CONSULTANCY_CONFIG);

  // If saved config came from an earlier version before `sections` existed,
  // hydrate default sections with any legacy copy fields so nothing is lost.
  if (!Array.isArray(saved.sections) && Array.isArray(base.sections)) {
    base.sections = base.sections.map((sec) => {
      if (sec.type === "hero") {
        return {
          ...sec,
          eyebrow: saved.heroEyebrow ?? sec.eyebrow,
          title: saved.heroHeadline ?? sec.title,
          subtitle: saved.heroSubheadline ?? sec.subtitle,
          primaryCtaLabel: saved.heroPrimaryCtaLabel ?? sec.primaryCtaLabel,
          secondaryCtaLabel:
            saved.heroSecondaryCtaLabel ?? sec.secondaryCtaLabel,
        };
      }
      if (sec.type === "directory_ledger") {
        return {
          ...sec,
          eyebrow: saved.ledgerEyebrow ?? sec.eyebrow,
          title: saved.ledgerHeading ?? sec.title,
        };
      }
      if (sec.type === "plans") {
        return {
          ...sec,
          eyebrow: saved.plansEyebrow ?? sec.eyebrow,
          title: saved.plansHeading ?? sec.title,
        };
      }
      return sec;
    });
  }

  return {
    ...base,
    ...saved,
  };
}

export async function getMergedConsultancyConfig(
  prisma: DbClient,
): Promise<ConsultancyConfigSettings> {
  const row = await prisma.siteSetting.findUnique({
    where: { key: "consultancy_config" },
  });
  return mergeConsultancyConfig(row?.valueJson);
}

export function buildVendorTeasers(
  vendors: Array<{
    id: string;
    city: string | null;
    state: string | null;
    category: string;
    supplySpecialty: string | null;
    isVerified: boolean;
  }>,
): VendorTeaserDto[] {
  return vendors.map((v, idx) => ({
    id: v.id,
    city: v.city ?? "India",
    state: v.state ?? "",
    category: v.category,
    specialtySummary: v.supplySpecialty ?? v.category,
    lockedPhonePreview: `+91 ••••• •••${String((idx + 17) * 3).slice(-2)}`,
    lockedSocialPreview: `@•••••••• (${v.city ?? "Verified"})`,
    isVerified: v.isVerified,
  }));
}
