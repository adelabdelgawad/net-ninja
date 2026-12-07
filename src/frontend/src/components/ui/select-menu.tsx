import { type JSX } from 'solid-js';
import * as SelectPrimitive from '@kobalte/core/select';
import { cn } from '~/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectMenuProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  /** Trigger look; defaults to the form field look. */
  class?: string;
}

const triggerBase =
  'inline-flex h-[38px] w-full items-center justify-between gap-2 rounded border px-3 text-left text-[14px] transition-colors ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 ' +
  'data-[expanded]:border-brand';

/** Field look (forms): grey filled like the inputs. */
export const selectFieldTrigger =
  'border-[color-mix(in_srgb,var(--foreground)_22%,transparent)] bg-background text-foreground';
/** Brand outline look (page header pickers). */
export const selectBrandTrigger = 'h-[34px] border-brand bg-card text-brand';

const Chevron = (): JSX.Element => (
  <svg viewBox="0 0 24 24" class="h-4 w-4 shrink-0 opacity-70" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

/** Themed dropdown (Kobalte Select): the open list uses the app's popover tokens in light and dark. */
export const SelectMenu = (props: SelectMenuProps) => {
  const selected = () => props.options.find((o) => o.value === props.value) ?? null;
  return (
    <SelectPrimitive.Root<SelectOption>
      options={props.options}
      optionValue="value"
      optionTextValue="label"
      value={selected()}
      onChange={(opt) => opt && props.onChange(opt.value)}
      placeholder={props.placeholder}
      disabled={props.disabled}
      gutter={4}
      itemComponent={(item) => (
        <SelectPrimitive.Item
          item={item.item}
          class="flex cursor-pointer items-center justify-between gap-3 rounded px-3 py-2 text-[14px] text-popover-foreground outline-none data-[highlighted]:bg-accent data-[selected]:text-brand"
        >
          <SelectPrimitive.ItemLabel>{item.item.rawValue.label}</SelectPrimitive.ItemLabel>
          <SelectPrimitive.ItemIndicator class="text-brand">✓</SelectPrimitive.ItemIndicator>
        </SelectPrimitive.Item>
      )}
    >
      <SelectPrimitive.Trigger aria-label={props.ariaLabel} class={cn(triggerBase, props.class ?? selectFieldTrigger)}>
        <SelectPrimitive.Value<SelectOption> class="truncate">
          {(state) => state.selectedOption()?.label}
        </SelectPrimitive.Value>
        <SelectPrimitive.Icon>
          <Chevron />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content class="z-[60] min-w-[var(--kb-popper-anchor-width)] rounded border border-border bg-popover p-1 shadow-[0_8px_24px_rgba(0,0,0,0.14)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
          <SelectPrimitive.Listbox class="max-h-[280px] overflow-y-auto outline-none" />
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
};
