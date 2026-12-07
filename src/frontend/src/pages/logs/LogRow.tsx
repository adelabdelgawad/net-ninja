import { type Component, Show, createSignal } from 'solid-js';
import type { Log } from '~/types';
import { formatShortDateTime } from '~/lib/date';
import { btnPrimarySm } from '~/components/ui/form-styles';
import { showToast } from '~/components/ui/toast';
import { cn } from '~/lib/utils';
import { levelStyle } from './logUtils';

interface LogRowProps {
  log: Log;
  lineName: string | null;
}

const copyLog = (log: Log) => {
  navigator.clipboard.writeText(JSON.stringify(log, null, 2));
  showToast({ title: 'Copied to clipboard', variant: 'default', duration: 2000 });
};

/** One log entry: summary line, click to expand the full message and copy it. */
export const LogRow: Component<LogRowProps> = (props) => {
  const [open, setOpen] = createSignal(false);
  const style = () => levelStyle(props.log);
  const source = () => [props.log.function, props.log.processId?.slice(0, 8)].filter(Boolean).join(' · ');

  return (
    <li class="border-b border-border last:border-b-0">
      <button
        type="button"
        aria-expanded={open()}
        onClick={() => setOpen((v) => !v)}
        class="flex w-full flex-col gap-1 px-5 py-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px]">
          <span class="flex items-center gap-1.5">
            <span class={cn('h-2 w-2 rounded-full', style().dot)} />
            <span class={style().text}>{style().word}</span>
          </span>
          <span class="tabular-nums text-foreground">{formatShortDateTime(props.log.timestamp)}</span>
          <Show when={props.lineName}>
            <span class="text-foreground">{props.lineName}</span>
          </Show>
          <Show when={source()}>
            <span class="text-[12px] text-muted-foreground">{source()}</span>
          </Show>
        </div>
        <p class={cn('text-[14px] text-foreground', !open() && 'line-clamp-2')}>
          {open() ? '' : (props.log.message || '-')}
        </p>
      </button>
      <Show when={open()}>
        <div class="flex items-start justify-between gap-4 px-5 pb-3">
          <p class="min-w-0 whitespace-pre-wrap break-words text-[14px] text-foreground">{props.log.message || '-'}</p>
          <button type="button" class={btnPrimarySm} onClick={() => copyLog(props.log)}>Copy</button>
        </div>
      </Show>
    </li>
  );
};
