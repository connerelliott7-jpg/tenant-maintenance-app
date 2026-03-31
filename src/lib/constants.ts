export const PROPERTY_ADDRESS = "1517 Brookbank Ave, Charleston, SC 29412";

export const PROPERTY_NAME = "1517 Brookbank Ave";

export const UNIT_OPTIONS = ["Unit A", "Unit B"] as const;

export const CATEGORY_OPTIONS = [
  "HVAC",
  "Plumbing",
  "Electrical",
  "Appliance",
  "Pest",
  "General repair",
  "Exterior",
  "Other",
] as const;

export const PRIORITY_OPTIONS = ["Low", "Medium", "High", "Emergency"] as const;

export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
