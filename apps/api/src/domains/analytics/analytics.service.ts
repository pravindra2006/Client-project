import type {
  AnalyticsEventName,
  ConversionAnalyticsDto,
} from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";

export async function recordAnalyticsEvent(
  prisma: DbClient,
  input: {
    eventName: AnalyticsEventName;
    sessionHash?: string;
    categorySlug?: string;
    city?: string;
    metadataJson?: Record<string, unknown>;
  },
  userId?: string | null,
): Promise<void> {
  await prisma.analyticsEvent.create({
    data: {
      eventName: input.eventName,
      sessionHash: input.sessionHash ?? null,
      userId: userId ?? null,
      categorySlug: input.categorySlug ?? null,
      city: input.city ?? null,
      metadataJson: (input.metadataJson ?? {}) as Prisma.InputJsonValue,
    },
  });
}

export async function getConversionAnalytics(
  prisma: DbClient,
): Promise<ConversionAnalyticsDto> {
  const [events, leads, selections] = await Promise.all([
    prisma.analyticsEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 2000,
    }),
    prisma.consultancyLead.findMany({
      select: { id: true, status: true, city: true },
    }),
    prisma.leadServiceSelection.findMany({
      select: { categoryName: true },
    }),
  ]);

  const eventCounts: Record<string, number> = {};
  const categoryCounts = new Map<string, number>();
  const cityCounts = new Map<string, number>();

  for (const ev of events) {
    eventCounts[ev.eventName] = (eventCounts[ev.eventName] ?? 0) + 1;
    if (ev.categorySlug) {
      categoryCounts.set(
        ev.categorySlug,
        (categoryCounts.get(ev.categorySlug) ?? 0) + 1,
      );
    }
    if (ev.city) {
      cityCounts.set(ev.city, (cityCounts.get(ev.city) ?? 0) + 1);
    }
  }

  for (const sel of selections) {
    categoryCounts.set(
      sel.categoryName,
      (categoryCounts.get(sel.categoryName) ?? 0) + 1,
    );
  }

  const leadStatusBreakdown: Record<string, number> = {
    new: 0,
    contacted: 0,
    quoted: 0,
    won: 0,
    lost: 0,
  };

  for (const lead of leads) {
    leadStatusBreakdown[lead.status] =
      (leadStatusBreakdown[lead.status] ?? 0) + 1;
    if (lead.city) {
      cityCounts.set(lead.city, (cityCounts.get(lead.city) ?? 0) + 1);
    }
  }

  const totalLeads = leads.length;
  const quotedLeads =
    (leadStatusBreakdown.quoted ?? 0) + (leadStatusBreakdown.won ?? 0);
  const wonLeads = leadStatusBreakdown.won ?? 0;

  return {
    eventCounts,
    topCategories: Array.from(categoryCounts.entries())
      .map(([categorySlug, count]) => ({ categorySlug, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    cityDemand: Array.from(cityCounts.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    leadStatusBreakdown,
    totalLeads,
    quotedLeads,
    wonLeads,
    leadToQuoteRatePct:
      totalLeads > 0 ? Math.round((quotedLeads / totalLeads) * 100) : 0,
    leadToWonRatePct:
      totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0,
  };
}
