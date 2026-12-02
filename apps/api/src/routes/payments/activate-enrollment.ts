import type { DbClient } from "../../db/prisma";

export async function activateEnrollmentTransaction(
  prisma: DbClient,
  params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature?: string | null;
  },
): Promise<{ enrollmentId: string; userId: string }> {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
      include: { package: true },
    });

    if (!payment) {
      throw new Error(`Payment order ${params.razorpayOrderId} not found`);
    }

    if (payment.status === "captured") {
      const existing = await tx.enrollment.findFirst({
        where: { paymentId: payment.id },
      });
      if (existing) {
        return { enrollmentId: existing.id, userId: payment.userId };
      }
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature:
          params.razorpaySignature ?? payment.razorpaySignature,
        status: "captured",
        verifiedAt: payment.verifiedAt ?? new Date(),
      },
    });

    const validityDays = payment.package.validityDays;
    const now = new Date();

    const activeExisting = await tx.enrollment.findFirst({
      where: {
        userId: payment.userId,
        packageId: payment.packageId,
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: "desc" },
    });

    if (activeExisting) {
      const nextExpiry =
        validityDays && activeExisting.expiresAt
          ? new Date(
              activeExisting.expiresAt.getTime() + validityDays * 86400 * 1000,
            )
          : null;

      const updated = await tx.enrollment.update({
        where: { id: activeExisting.id },
        data: {
          paymentId: payment.id,
          expiresAt: nextExpiry,
        },
      });
      return { enrollmentId: updated.id, userId: payment.userId };
    }

    const expiresAt = validityDays
      ? new Date(now.getTime() + validityDays * 86400 * 1000)
      : null;

    const created = await tx.enrollment.create({
      data: {
        userId: payment.userId,
        packageId: payment.packageId,
        paymentId: payment.id,
        status: "active",
        startsAt: now,
        expiresAt,
      },
    });

    return { enrollmentId: created.id, userId: payment.userId };
  });
}
