import { apiFetch } from "@/lib/api";

export interface CreateLmsBookingInput {
  enrollmentId: string;
  slotAt: string;
  topic: string;
  notes?: string;
}

export async function createLmsBooking(payload: CreateLmsBookingInput) {
  const { data } = await apiFetch("/api/lms/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}
