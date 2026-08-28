import { siteConfig } from "@/config/site";
import { generateWhatsAppUrl } from "./utils";

let runtimeWhatsAppNumber = siteConfig.whatsappNumber;

/** Used by SiteSettingsProvider after loading admin WhatsApp number. */
export function setWhatsAppNumber(number: string) {
  const digits = number.replace(/\D/g, "");
  if (digits.length >= 10) runtimeWhatsAppNumber = digits;
}

export function getWhatsAppNumber() {
  return runtimeWhatsAppNumber;
}

export function whatsappProductInquiry(
  productName: string,
  options?: { size?: string; color?: string },
): string {
  const extras = [
    options?.color ? `Color: ${options.color}` : null,
    options?.size ? `Size: ${options.size}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const message = extras
    ? `Hi, I'm interested in the "${productName}" (${extras}) at The Gentleman Store. Could you share more details and availability?`
    : `Hi, I'm interested in the "${productName}" at The Gentleman Store. Could you share more details and availability?`;
  return generateWhatsAppUrl(getWhatsAppNumber(), message);
}

export function whatsappWeddingInquiry(): string {
  const message = `Hello! I'm looking for wedding attire at The Gentleman Store. I'd love to explore your wedding collection and discuss options. Thank you!`;
  return generateWhatsAppUrl(getWhatsAppNumber(), message);
}

export function whatsappGeneralInquiry(): string {
  const message = `Hi! I have a query about The Gentleman Store. Could someone please assist me?`;
  return generateWhatsAppUrl(getWhatsAppNumber(), message);
}

export function whatsappAppointmentRequest(): string {
  const message = `Hello! I'd like to book an appointment at The Gentleman Store. Could you please suggest available slots? Thank you!`;
  return generateWhatsAppUrl(getWhatsAppNumber(), message);
}

export function whatsappStoreVisit(address?: string): string {
  const place = address || siteConfig.location.address;
  const message = `Hi! I'd like to visit The Gentleman Store at ${place}. Are you open right now?`;
  return generateWhatsAppUrl(getWhatsAppNumber(), message);
}

export function whatsappLeadMessage(message: string): string {
  return generateWhatsAppUrl(getWhatsAppNumber(), message);
}
