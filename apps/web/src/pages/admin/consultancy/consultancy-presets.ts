import type { BookingStatus } from "@devashish/shared";

export const VENDOR_CATEGORY_PRESETS = [
  "Perfume & Attar Suppliers",
  "Bamboo Sticks & Charcoal",
  "Premix & Raw Materials",
  "Bottles, Boxes & Packaging",
  "Agarbatti & Soap Machinery",
  "Brand Marketing & Media",
];

export const INDIAN_STATE_PRESETS = [
  "Madhya Pradesh",
  "Maharashtra",
  "Gujarat",
  "Uttar Pradesh",
  "Rajasthan",
  "Delhi NCR",
  "Karnataka",
  "Tamil Nadu",
  "West Bengal",
  "Telangana",
  "Andhra Pradesh",
  "Punjab",
  "Haryana",
  "Bihar",
  "Odisha",
  "Kerala",
  "Chhattisgarh",
  "Jharkhand",
  "Assam",
];

export const VALIDITY_PRESET_OPTIONS = [
  { value: "30", label: "30 Days (1 Month)" },
  { value: "90", label: "90 Days (3 Months)" },
  { value: "180", label: "180 Days (6 Months)" },
  { value: "365", label: "365 Days (1 Year)" },
  { value: "lifetime", label: "Lifetime Access" },
  { value: "custom", label: "Custom Days..." },
];

export const BOOKING_STATUS_OPTIONS: Array<{
  value: BookingStatus;
  label: string;
}> = [
  { value: "pending", label: "Pending Review" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];
