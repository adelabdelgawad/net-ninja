import type { Email, EmailCreate, EmailUpdate, SmtpConfig, SmtpConfigCreate, SmtpConfigUpdate } from '~/types';
import { applyVendorDefaults } from '~/utils/smtp-vendors';

export type EmailTab = 'smtp' | 'recipients';

export const emailTabHref = (tab: EmailTab) => `/email-settings?tab=${tab}`;

export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'An unexpected error occurred');

export const emptySmtpForm = (): Partial<SmtpConfigCreate> =>
  applyVendorDefaults('gmail', { name: '', username: '', password: '', senderEmail: '', senderName: 'NetBOT' });

/** Form values for editing an SMTP server (the password is never prefilled). */
export const toSmtpForm = (c: SmtpConfig): Partial<SmtpConfigCreate> => ({
  name: c.name,
  host: c.host,
  port: c.port,
  vendor: c.vendor,
  username: c.username,
  password: '',
  senderEmail: c.senderEmail,
  senderName: c.senderName,
  useTls: c.useTls,
});

/** Update payload: the password is only sent when it was changed. */
export const toSmtpUpdate = (d: Partial<SmtpConfigCreate>): SmtpConfigUpdate => {
  const data: SmtpConfigUpdate = {
    name: d.name,
    host: d.host,
    port: d.port,
    vendor: d.vendor,
    username: d.username,
    senderEmail: d.senderEmail,
    senderName: d.senderName,
    useTls: d.useTls,
  };
  if (d.password) data.password = d.password;
  return data;
};

/** Returns an error to show, '' to silently refuse (missing required fields), or null when valid for creation. */
export const smtpCreateIssue = (d: Partial<SmtpConfigCreate>): { title: string; description: string } | '' | null => {
  if (d.vendor === 'exchange' && !d.host) {
    return { title: 'Host required', description: 'Exchange requires explicit host configuration' };
  }
  if (!d.name || !d.username || !d.password || !d.senderEmail) return '';
  if (!d.host) return { title: 'Host required', description: 'SMTP host is required' };
  return null;
};

export const emptyRecipientForm = (): Partial<EmailCreate> => ({ name: '', recipient: '', isActive: true });

export const toRecipientForm = (e: Email): Partial<EmailCreate> => ({
  name: e.name || '',
  recipient: e.recipient,
  isActive: e.isActive,
});

export const toRecipientUpdate = (d: Partial<EmailCreate>): EmailUpdate => ({
  name: d.name,
  recipient: d.recipient,
  isActive: d.isActive,
});
