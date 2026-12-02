import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { mergeConsultancyConfig } from "../../../lib/catalog";
import { jsonSuccess, resolvePrismaContext } from "../../../lib/http";

export const cmsGetShellRoutes = new Hono<{ Bindings: WorkerBindings }>();

cmsGetShellRoutes.get("/shell", async (c) => {
  const { prisma, previewMode } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonSuccess(c, {
      configured: false,
      identity: {},
      consultancyConfig: {},
      mainNav: [],
      footerNav: [],
      consultancyNav: [],
      categories: [],
    });
  }

  const [identityRow, consultancyRow, navItems, categories] = await Promise.all(
    [
      prisma.siteSetting.findUnique({ where: { key: "company_identity" } }),
      prisma.siteSetting.findUnique({ where: { key: "consultancy_config" } }),
      prisma.navigationItem.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
    ],
  );

  return jsonSuccess(c, {
    configured: true,
    previewMode,
    identity: identityRow?.valueJson ?? {},
    consultancyConfig: mergeConsultancyConfig(consultancyRow?.valueJson),
    mainNav: navItems.filter((n) => n.vertical === "main"),
    footerNav: navItems.filter((n) => n.vertical === "footer"),
    consultancyNav: navItems.filter((n) => n.vertical === "consultancy"),
    categories,
  });
});
