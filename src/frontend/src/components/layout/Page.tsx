import type { JSX, ParentComponent } from 'solid-js';
import { Show } from 'solid-js';
import { cn } from '~/lib/utils';

/**
 * The one page body used by every route: centred 1200px column with the dashboard's side spacing.
 * `fill` makes the column take the full height (for pages whose content scrolls inside, like tables).
 */
export const Page: ParentComponent<{ fill?: boolean; class?: string }> = (props) => (
  <div class={cn('h-full', props.fill ? 'overflow-hidden' : 'overflow-y-auto')}>
    <div
      class={cn(
        'mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-6 py-6',
        props.fill && 'h-full min-h-0',
        props.class
      )}
    >
      {props.children}
    </div>
  </div>
);

/** Page title row: title, optional subtitle, actions on the right. */
export const PageHeader = (props: { title: string; subtitle?: JSX.Element; actions?: JSX.Element }) => (
  <div class="flex items-end justify-between gap-4">
    <div class="min-w-0">
      <h1 class="text-[22px] font-normal text-foreground">{props.title}</h1>
      <Show when={props.subtitle}>
        <p class="text-[13px] text-muted-foreground">{props.subtitle}</p>
      </Show>
    </div>
    <Show when={props.actions}>
      <div class="flex shrink-0 items-center gap-3">{props.actions}</div>
    </Show>
  </div>
);
