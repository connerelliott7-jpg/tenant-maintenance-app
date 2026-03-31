type Env = {
  DB: D1Database;
  ADMIN_NOTIFICATION_EMAIL?: string;
  EMAIL_FROM?: string;
  EMAIL_PROVIDER_API_KEY?: string;
  ALLOWED_ORIGIN?: string;
};

const PROPERTY_ADDRESS = "1517 Brookbank Ave, Charleston, SC 29412";
const PROPERTY_NAME = "1517 Brookbank Ave";
const UNIT_OPTIONS = new Set(["Unit A", "Unit B"]);

const CATEGORY_OPTIONS = new Set([
  "HVAC",
  "Plumbing",
  "Electrical",
  "Appliance",
  "Pest",
  "General repair",
  "Exterior",
  "Other",
]);

const PRIORITY_OPTIONS = new Set(["Low", "Medium", "High", "Emergency"]);
const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

type FieldErrors = Record<string, string>;

function json(
  body: unknown,
  status: number,
  headers: Record<string, string> = {}
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

function getCorsHeaders(request: Request, env: Env) {
  const requestOrigin = request.headers.get("Origin");
  const allowedOrigin = env.ALLOWED_ORIGIN?.trim();

  if (!allowedOrigin) {
    return {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
  }

  if (!requestOrigin || requestOrigin !== allowedOrigin) {
    return {} as Record<string, string>;
  }

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function buildTicketNumber() {
  const timestamp = Date.now().toString().slice(-8);
  const suffix = crypto.randomUUID().slice(0, 4).toUpperCase();

  return `MT-${timestamp}-${suffix}`;
}

function formatTimestamp(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validateTicket(formData: FormData) {
  const fieldErrors: FieldErrors = {};
  const tenantName = normalizeString(formData.get("tenantName"));
  const tenantEmail = normalizeString(formData.get("tenantEmail"));
  const tenantPhone = normalizeString(formData.get("tenantPhone"));
  const propertyUnit = normalizeString(formData.get("propertyUnit"));
  const subject = normalizeString(formData.get("subject"));
  const category = normalizeString(formData.get("category"));
  const priority = normalizeString(formData.get("priority"));
  const description = normalizeString(formData.get("description"));
  const accessInstructions = normalizeString(formData.get("accessInstructions"));
  const permissionRaw = normalizeString(formData.get("permissionToEnter"));
  const attachment = formData.get("attachment");
  const file = attachment instanceof File && attachment.size > 0 ? attachment : null;

  if (tenantName.length < 2) {
    fieldErrors.tenantName = "Enter the resident's full name.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tenantEmail)) {
    fieldErrors.tenantEmail = "Enter a valid email address.";
  }

  if (tenantPhone.length < 7) {
    fieldErrors.tenantPhone = "Enter a valid phone number.";
  }

  if (!UNIT_OPTIONS.has(propertyUnit)) {
    fieldErrors.propertyUnit = "Select your unit.";
  }

  if (subject.length < 3) {
    fieldErrors.subject = "Enter a short subject.";
  }

  if (!CATEGORY_OPTIONS.has(category)) {
    fieldErrors.category = "Select a category.";
  }

  if (!PRIORITY_OPTIONS.has(priority)) {
    fieldErrors.priority = "Select a priority.";
  }

  if (description.length < 10) {
    fieldErrors.description = "Provide a brief description of the issue.";
  }

  if (accessInstructions.length > 500) {
    fieldErrors.accessInstructions =
      "Access instructions must be 500 characters or fewer.";
  }

  if (permissionRaw !== "yes" && permissionRaw !== "no") {
    fieldErrors.permissionToEnter =
      "Select whether maintenance has permission to enter.";
  }

  if (file && !ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
    fieldErrors.attachment =
      "Attachments must be a JPG, PNG, WEBP image, or PDF.";
  }

  if (file && file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    fieldErrors.attachment = "Attachments must be 5 MB or smaller.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false as const,
      fieldErrors,
    };
  }

  return {
    success: true as const,
    data: {
      tenantName,
      tenantEmail,
      tenantPhone,
      propertyUnit,
      subject,
      category,
      priority,
      description,
      accessInstructions: accessInstructions || null,
      permissionToEnter: permissionRaw === "yes",
      attachmentName: file?.name ?? null,
      attachmentMimeType: file?.type ?? null,
      attachmentSizeBytes: file?.size ?? null,
    },
  };
}

async function sendEmail({
  env,
  to,
  subject,
  text,
  html,
}: {
  env: Env;
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  if (!env.EMAIL_PROVIDER_API_KEY || !env.EMAIL_FROM) {
    return {
      delivered: false,
      reason: "Email settings are not configured.",
    };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.EMAIL_PROVIDER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();

    console.error("Resend request failed", errorText);

    return {
      delivered: false,
      reason: "Email delivery request failed.",
    };
  }

  return {
    delivered: true,
    reason: null,
  };
}

function buildTicketTextBody(ticket: {
  ticketNumber: string;
  propertyAddress: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string;
  propertyUnit: string;
  subject: string;
  category: string;
  priority: string;
  description: string;
  accessInstructions: string | null;
  permissionToEnter: boolean;
  createdAt: Date;
  attachmentName: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
}) {
  const attachmentInfo = ticket.attachmentName
    ? `${ticket.attachmentName} (${ticket.attachmentMimeType || "unknown type"}, ${
        ticket.attachmentSizeBytes || 0
      } bytes)`
    : "None";

  return [
    `Ticket ID: ${ticket.ticketNumber}`,
    `Property: ${ticket.propertyAddress}`,
    `Unit: ${ticket.propertyUnit}`,
    `Tenant name: ${ticket.tenantName}`,
    `Tenant email: ${ticket.tenantEmail}`,
    `Phone number: ${ticket.tenantPhone}`,
    `Subject: ${ticket.subject}`,
    `Category: ${ticket.category}`,
    `Priority: ${ticket.priority}`,
    `Description: ${ticket.description}`,
    `Access instructions: ${ticket.accessInstructions || "None provided"}`,
    `Permission to enter: ${ticket.permissionToEnter ? "Yes" : "No"}`,
    `Submitted: ${formatTimestamp(ticket.createdAt)}`,
    `Attachment: ${attachmentInfo}`,
  ].join("\n");
}

function buildTicketHtmlBody(ticket: {
  ticketNumber: string;
  propertyAddress: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string;
  propertyUnit: string;
  subject: string;
  category: string;
  priority: string;
  description: string;
  accessInstructions: string | null;
  permissionToEnter: boolean;
  createdAt: Date;
  attachmentName: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
}) {
  const rows = [
    ["Ticket ID", ticket.ticketNumber],
    ["Property", ticket.propertyAddress],
    ["Unit", ticket.propertyUnit],
    ["Tenant name", ticket.tenantName],
    ["Tenant email", ticket.tenantEmail],
    ["Phone number", ticket.tenantPhone],
    ["Subject", ticket.subject],
    ["Category", ticket.category],
    ["Priority", ticket.priority],
    ["Description", ticket.description],
    ["Access instructions", ticket.accessInstructions || "None provided"],
    ["Permission to enter", ticket.permissionToEnter ? "Yes" : "No"],
    ["Submitted", formatTimestamp(ticket.createdAt)],
    [
      "Attachment",
      ticket.attachmentName
        ? `${ticket.attachmentName} (${ticket.attachmentMimeType || "unknown type"}, ${
            ticket.attachmentSizeBytes || 0
          } bytes)`
        : "None",
    ],
  ]
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 0;color:#667085;font-size:14px;vertical-align:top;width:148px;">${escapeHtml(label)}</td>
          <td style="padding:10px 0;color:#101828;font-size:14px;line-height:1.5;font-weight:500;">${escapeHtml(value)}</td>
        </tr>
      `
    )
    .join("");

  return `
    <div style="background:#eef1f5;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#101828;">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #d6dce5;border-radius:16px;overflow:hidden;">
        <div style="padding:20px 24px;border-bottom:1px solid #e4e7ec;background:#f8fafc;">
          <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#667085;">Maintenance request</div>
          <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;">${escapeHtml(ticket.subject)}</h1>
          <p style="margin:8px 0 0;font-size:14px;color:#475467;">Priority: ${escapeHtml(ticket.priority)} | ${escapeHtml(ticket.propertyAddress)} | ${escapeHtml(ticket.propertyUnit)}</p>
        </div>
        <div style="padding:24px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
            ${rows}
          </table>
        </div>
      </div>
    </div>
  `;
}

export default {
  async fetch(request, env): Promise<Response> {
    const corsHeaders = getCorsHeaders(request, env);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    if (request.method !== "POST" || url.pathname !== "/api/tickets") {
      return json({ error: "Not found." }, 404, corsHeaders);
    }

    try {
      const formData = await request.formData();
      const validation = validateTicket(formData);

      if (!validation.success) {
        return json(
          {
            error: "Please correct the highlighted fields.",
            fieldErrors: validation.fieldErrors,
          },
          400,
          corsHeaders
        );
      }

      const ticketNumber = buildTicketNumber();
      const createdAt = new Date();

      await env.DB.prepare(
        `
          INSERT INTO tickets (
            id,
            ticket_number,
            property_address,
            tenant_name,
            tenant_email,
            tenant_phone,
            property_unit,
            subject,
            category,
            priority,
            description,
            access_instructions,
            permission_to_enter,
            attachment_name,
            attachment_mime_type,
            attachment_size_bytes,
            created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
        .bind(
          crypto.randomUUID(),
          ticketNumber,
          PROPERTY_ADDRESS,
          validation.data.tenantName,
          validation.data.tenantEmail,
          validation.data.tenantPhone,
          validation.data.propertyUnit,
          validation.data.subject,
          validation.data.category,
          validation.data.priority,
          validation.data.description,
          validation.data.accessInstructions,
          validation.data.permissionToEnter ? 1 : 0,
          validation.data.attachmentName,
          validation.data.attachmentMimeType,
          validation.data.attachmentSizeBytes,
          createdAt.toISOString()
        )
        .run();

      const ticket = {
        ticketNumber,
        createdAt,
        propertyAddress: PROPERTY_ADDRESS,
        ...validation.data,
      };

      const adminNotification =
        env.ADMIN_NOTIFICATION_EMAIL
          ? await sendEmail({
              env,
              to: env.ADMIN_NOTIFICATION_EMAIL,
              subject: `New Maintenance Ticket - [${ticket.priority}] - ${PROPERTY_NAME} - ${ticket.propertyUnit} - [${ticket.subject}]`,
              text: buildTicketTextBody(ticket),
              html: buildTicketHtmlBody(ticket),
            })
          : {
              delivered: false,
              reason: "Admin notification email is not configured.",
            };

      const tenantConfirmation = await sendEmail({
        env,
        to: ticket.tenantEmail,
        subject: `Maintenance request received - ${ticket.ticketNumber}`,
        text: [
          `We received your maintenance request for ${ticket.propertyAddress}, ${ticket.propertyUnit}.`,
          "",
          `Reference number: ${ticket.ticketNumber}`,
          `Subject: ${ticket.subject}`,
          `Priority: ${ticket.priority}`,
          "",
          "Our team will review the request and follow up if more details are needed.",
        ].join("\n"),
        html: `
          <div style="background:#eef1f5;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#101828;">
            <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #d6dce5;border-radius:16px;padding:24px;">
              <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#667085;">Request received</div>
              <h1 style="margin:8px 0 12px;font-size:22px;line-height:1.3;">Maintenance request submitted</h1>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#475467;">We received your maintenance request for ${escapeHtml(ticket.propertyAddress)}, ${escapeHtml(ticket.propertyUnit)}.</p>
              <p style="margin:0 0 8px;font-size:15px;"><strong>Reference number:</strong> ${escapeHtml(ticket.ticketNumber)}</p>
              <p style="margin:0 0 8px;font-size:15px;"><strong>Subject:</strong> ${escapeHtml(ticket.subject)}</p>
              <p style="margin:0;font-size:15px;"><strong>Priority:</strong> ${escapeHtml(ticket.priority)}</p>
            </div>
          </div>
        `,
      });

      return json(
        {
          ticketNumber,
          createdAt: createdAt.toISOString(),
          notification: adminNotification,
          confirmation: tenantConfirmation,
        },
        200,
        corsHeaders
      );
    } catch (error) {
      console.error("Ticket submission failed", error);

      return json(
        {
          error: "Unable to submit the maintenance request right now.",
        },
        500,
        corsHeaders
      );
    }
  },
} satisfies ExportedHandler<Env>;
