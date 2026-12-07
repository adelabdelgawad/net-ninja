import { type JSX, For } from 'solid-js';
import { cn } from '~/lib/utils';

export interface SegmentedTabItem<T extends string> {
  key: T;
  label: JSX.Element;
  title?: string;
}

interface SegmentedTabsProps<T extends string> {
  items: SegmentedTabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  ariaLabel: string;
  class?: string;
}

/**
 * MyWE tab bar: purple outline, equal segments split by purple dividers, the active segment
 * filled purple with white text (its neighbours' dividers hidden so the fill reads as one tab).
 */
export const SegmentedTabs = <T extends string>(props: SegmentedTabsProps<T>) => (
  <div role="tablist" aria-label={props.ariaLabel} class={cn('flex rounded border border-brand', props.class)}>
    <For each={props.items}>
      {(item) => {
        const active = () => props.value === item.key;
        return (
          <button
            type="button"
            role="tab"
            aria-selected={active()}
            title={item.title}
            onClick={() => props.onChange(item.key)}
            class={cn(
              'flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-4 py-1.5 text-[14px] transition-colors',
              'border-l border-brand first:border-l-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active()
                ? 'rounded border-l-transparent bg-brand text-white [&+button]:border-l-transparent'
                : 'rounded-none text-brand hover:bg-accent'
            )}
          >
            {item.label}
          </button>
        );
      }}
    </For>
  </div>
);
