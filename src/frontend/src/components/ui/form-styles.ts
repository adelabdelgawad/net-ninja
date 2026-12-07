/**
 * MyWE form look shared by every configuration modal: 14px label above a grey filled field,
 * 4px corners, solid brand primary and brand-outline secondary buttons.
 */
const fieldBase =
  'h-[38px] w-full rounded border border-[color-mix(in_srgb,var(--foreground)_22%,transparent)] bg-background px-3 ' +
  'text-[14px] text-foreground transition-colors placeholder:text-muted-foreground ' +
  'focus:border-brand focus:bg-card focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

export const inputClass = fieldBase;
export const selectClass = `${fieldBase} cursor-pointer`;
export const labelClass = 'mb-1.5 block text-[14px] text-foreground';
export const sectionHeaderClass = 'mb-3 text-[17px] font-normal text-foreground';

const btnBase =
  'inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded border px-5 text-[15px] ' +
  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

/** Solid brand button: the main action (Save, Add, Run). */
export const btnPrimary = `${btnBase} border-brand bg-brand text-white hover:bg-brand/90`;
/** Compact purple button for tight spots (copy, retry, per-row download). */
export const btnPrimarySm =
  'inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded border border-brand bg-brand px-3 text-[13px] ' +
  'text-white transition-colors hover:bg-brand/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
  'disabled:cursor-not-allowed disabled:opacity-50';
/** Solid magenta button: destructive actions (Delete). */
export const btnDanger = `${btnBase} border-brand-2 bg-brand-2 text-white hover:bg-brand-2/90`;

/** A form page section card (MyWE "Personal Information" block) and its title. */
export const formCardClass = 'surface px-8 py-6';
export const formCardTitleClass = 'mb-6 text-[22px] font-normal text-foreground';
