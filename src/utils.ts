/**
 * Generates a QR image URL for a given WhatsApp link.
 * Useful when the UI wants to show QR scan as an alternative to opening wa.me directly.
 */
export function getWhatsAppQrCodeUrl(waLink: string, size = 256): string {
  const safeSize = Math.max(64, Math.min(size, 1024));
  return `https://api.qrserver.com/v1/create-qr-code/?size=${safeSize}x${safeSize}&margin=12&data=${encodeURIComponent(waLink)}`;
}
