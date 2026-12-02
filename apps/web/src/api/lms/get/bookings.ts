import type { ConsultationBookingDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface LmsBookingsPayload {
  bookings: ConsultationBookingDto[];
  remainingCredits: number;
}

export async function fetchLmsBookings(): Promise<LmsBookingsPayload> {
  const { data } = await apiFetch<LmsBookingsPayload>("/api/lms/bookings");
  return data;
}
