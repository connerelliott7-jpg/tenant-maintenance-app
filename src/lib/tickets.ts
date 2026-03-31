import { z } from "zod";

import {
  ALLOWED_ATTACHMENT_TYPES,
  CATEGORY_OPTIONS,
  MAX_ATTACHMENT_SIZE_BYTES,
  PRIORITY_OPTIONS,
  UNIT_OPTIONS,
} from "@/lib/constants";

export const ticketSchema = z.object({
  tenantName: z.string().trim().min(2, "Enter the resident's full name."),
  tenantEmail: z.email("Enter a valid email address."),
  tenantPhone: z.string().trim().min(7, "Enter a valid phone number."),
  propertyUnit: z.enum(UNIT_OPTIONS, {
    message: "Select your unit.",
  }),
  subject: z.string().trim().min(3, "Enter a short subject."),
  category: z.enum(CATEGORY_OPTIONS, {
    message: "Select a category.",
  }),
  priority: z.enum(PRIORITY_OPTIONS, {
    message: "Select a priority.",
  }),
  description: z
    .string()
    .trim()
    .min(10, "Provide a brief description of the issue."),
  accessInstructions: z
    .string()
    .trim()
    .max(500, "Access instructions must be 500 characters or fewer.")
    .optional()
    .transform((value) => value || undefined),
  permissionToEnter: z.preprocess(
    (value) => {
      if (value === "yes") {
        return true;
      }

      if (value === "no") {
        return false;
      }

      return value;
    },
    z.boolean({
      error: "Select whether maintenance has permission to enter.",
    })
  ),
});

export type TicketFormValues = z.infer<typeof ticketSchema>;

export type TicketFormErrors = Partial<
  Record<keyof TicketFormValues | "attachment", string>
>;

export function parseTicketFormData(formData: FormData) {
  return ticketSchema.safeParse({
    tenantName: formData.get("tenantName"),
    tenantEmail: formData.get("tenantEmail"),
    tenantPhone: formData.get("tenantPhone"),
    propertyUnit: formData.get("propertyUnit"),
    subject: formData.get("subject"),
    category: formData.get("category"),
    priority: formData.get("priority"),
    description: formData.get("description"),
    accessInstructions: formData.get("accessInstructions"),
    permissionToEnter: formData.get("permissionToEnter"),
  });
}

export function validateAttachment(file: File | null) {
  if (!file || file.size === 0) {
    return null;
  }

  if (
    !ALLOWED_ATTACHMENT_TYPES.includes(
      file.type as (typeof ALLOWED_ATTACHMENT_TYPES)[number]
    )
  ) {
    return "Attachments must be a JPG, PNG, WEBP image, or PDF.";
  }

  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return "Attachments must be 5 MB or smaller.";
  }

  return null;
}

export function zodIssuesToFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>
): TicketFormErrors {
  return issues.reduce<TicketFormErrors>((errors, issue) => {
    const key = issue.path[0];

    if (typeof key === "string" && !(key in errors)) {
      errors[key as keyof TicketFormErrors] = issue.message;
    }

    return errors;
  }, {});
}

export function buildTicketNumber() {
  const timestamp = Date.now().toString().slice(-8);
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();

  return `MT-${timestamp}-${suffix}`;
}
