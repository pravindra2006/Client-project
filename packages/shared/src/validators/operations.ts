import { z } from "zod";
import {
  enrollmentStatusSchema,
  userRoleSchema,
  userStatusSchema,
} from "./common";

export const studentGrantSchema = z.object({
  userId: z.string().uuid(),
  packageId: z.string().uuid(),
  validityDays: z.number().int().positive().nullable().optional(),
  notes: z.string().max(500).optional(),
});

export const enrollmentPatchSchema = z.object({
  enrollmentId: z.string().uuid(),
  status: enrollmentStatusSchema,
});

export const paymentRefundSchema = z.object({
  paymentId: z.string().uuid(),
});

export const userPatchSchema = z.object({
  userId: z.string().uuid(),
  role: userRoleSchema,
  status: userStatusSchema.optional(),
});
