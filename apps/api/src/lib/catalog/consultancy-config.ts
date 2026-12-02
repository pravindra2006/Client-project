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
    return { ...DEFAULT_CONSULTANCY_CONFIG };
  }
  return {
    ...DEFAULT_CONSULTANCY_CONFIG,
    ...(valueJson as Partial<ConsultancyConfigSettings>),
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
