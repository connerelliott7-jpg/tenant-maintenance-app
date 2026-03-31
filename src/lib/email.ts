import { Resend } from "resend";

import { PROPERTY_NAME } from "@/lib/constants";

type TicketEmailInput = {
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
  accessInstructions?: string | null;
  permissionToEnter: boolean;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  createdAt: Date;
};

const resendApiKey = process.env.EMAIL_PROVIDER_API_KEY;
const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
const fromEmail = process.env.EMAIL_FROM;

function getResendClient() {
  if (!resendApiKey) {
    return null;
  }

  return new Resend(resendApiKey);
}

function formatTimestamp(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatPermission(value: boolean) {
  return value ? "Yes" : "No";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function detailRows(ticket: TicketEmailInput) {
  const rows: Array<[string, string]> = [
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
    ["Permission to enter", formatPermission(ticket.permissionToEnter)],
    ["Submitted", formatTimestamp(ticket.createdAt)],
    [
      "Attachment",
      ticket.attachmentName
        ? ticket.attachmentUrl
          ? `${ticket.attachmentName} (${ticket.attachmentUrl})`
          : ticket.attachmentName
        : "None",
    ],
  ];

  return rows;
}

function buildTextBody(ticket: TicketEmailInput) {
  return detailRows(ticket)
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");
}

function buildHtmlBody(ticket: TicketEmailInput) {
  const rows = detailRows(ticket)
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

export async function sendTicketNotificationEmail(ticket: TicketEmailInput) {
  const client = getResendClient();

  if (!client || !adminEmail || !fromEmail) {
    return {
      delivered: false,
      reason: "Email settings are not configured.",
    };
  }

  await client.emails.send({
    from: fromEmail,
    to: adminEmail,
    subject: `New Maintenance Ticket - [${ticket.priority}] - ${PROPERTY_NAME} - ${ticket.propertyUnit} - [${ticket.subject}]`,
    replyTo: ticket.tenantEmail,
    text: buildTextBody(ticket),
    html: buildHtmlBody(ticket),
  });

  return {
    delivered: true,
    reason: null,
  };
}

export async function sendTenantConfirmationEmail(ticket: TicketEmailInput) {
  const client = getResendClient();

  if (!client || !fromEmail) {
    return {
      delivered: false,
      reason: "Email settings are not configured.",
    };
  }

  await client.emails.send({
    from: fromEmail,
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

  return {
    delivered: true,
    reason: null,
  };
}
