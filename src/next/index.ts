/**
 * Builds a stable client-side base path for the Next.js proxy routes.
 * Example output: `/api/auth/whatsapp-login`
 */
export function createNextWhatsAppLoginBasePath(
  routePrefix = "/api/auth/whatsapp-login"
): string {
  return `/${String(routePrefix).replace(/^\/+/, "").replace(/\/+$/, "")}`;
}
