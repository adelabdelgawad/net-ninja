import type { SmtpConfigCreate, SmtpSecurity, SmtpVendor } from '~/types';

export { type SmtpSecurity, type SmtpVendor };

/** Presets as in Andalusia Assist: each fills host, port and security; Custom leaves them as they are. */
export const SMTP_PRESETS: Record<SmtpVendor, Partial<Pick<SmtpConfigCreate, 'host' | 'port' | 'security'>>> = {
  custom: {},
  gmail: { host: 'smtp.gmail.com', port: 465, security: 'tls' },
  outlook365: { host: 'smtp.office365.com', port: 587, security: 'starttls' },
};

export const VENDOR_OPTIONS: { value: SmtpVendor; label: string }[] = [
  { value: 'custom', label: 'Custom' },
  { value: 'gmail', label: 'Gmail' },
  { value: 'outlook365', label: 'Outlook 365' },
];

export const SECURITY_OPTIONS: { value: SmtpSecurity; label: string }[] = [
  { value: 'none', label: 'None (internal relay only)' },
  { value: 'starttls', label: 'STARTTLS' },
  { value: 'tls', label: 'TLS' },
  { value: 'ews', label: 'Exchange (HTTPS)' },
];

export const securityLabel = (security: SmtpSecurity) =>
  SECURITY_OPTIONS.find((o) => o.value === security)?.label ?? security;

export function applyVendorDefaults(
  vendor: SmtpVendor,
  current: Partial<SmtpConfigCreate>
): Partial<SmtpConfigCreate> {
  return { ...current, vendor, ...SMTP_PRESETS[vendor] };
}

/** Choosing Exchange (HTTPS) moves the port to 443; EWS never answers on an SMTP port. */
export function applySecurity(current: Partial<SmtpConfigCreate>, security: SmtpSecurity): Partial<SmtpConfigCreate> {
  return { ...current, security, ...(security === 'ews' ? { port: 443 } : {}) };
}
