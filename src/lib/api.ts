export function getTicketEndpoint() {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

  if (!baseUrl) {
    return "/api/tickets";
  }

  return `${baseUrl.replace(/\/$/, "")}/api/tickets`;
}
