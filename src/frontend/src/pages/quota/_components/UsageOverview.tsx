import { type Component, For } from 'solid-js';
import { UsageGauge } from '~/components/charts/UsageGauge';
import { formatShortDateTime } from '~/lib/date';
import { cn } from '~/lib/utils';
import type { QuotaResult } from '~/types';
import { bestPerLine } from '~/lib/results';

interface UsageOverviewProps {
  /** Latest check per line (see `latestPerLine`), already filtered by the page. */
  lines: QuotaResult[];
  lineNames: Map<number, string>;
}

const formatGb = (value: number | null) =>
  value != null ? `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} GB` : '--';

/** Newest quota check per line, in line-name order. */
export const latestPerLine = (results: QuotaResult[], names: Map<number, string>) => {
  const latest = bestPerLine(results);
  const name = (id: number) => names.get(id) ?? `Line ${id}`;
  return [...latest.values()].sort((a, b) => name(a.lineId).localeCompare(name(b.lineId)));
};

export type UsageLevel = 'critical' | 'warning' | 'healthy' | 'no_data';

/** Usage levels (same thresholds the old history table used): ≥90% critical, ≥70% warning. */
export const usageLevel = (pct: number | null): UsageLevel => {
  if (pct == null) return 'no_data';
  if (pct >= 90) return 'critical';
  if (pct >= 70) return 'warning';
  return 'healthy';
};

const LEVEL_TEXT: Record<UsageLevel, string> = {
  critical: 'text-destructive',
  warning: 'text-warning',
  healthy: 'text-success',
  no_data: 'text-muted-foreground',
};

/** MyWE "usage details": one card per line with its latest check, stacked. */
export const UsageOverview: Component<UsageOverviewProps> = (props) => {
  const lineName = (id: number) => props.lineNames.get(id) ?? `Line ${id}`;

  return (
    <div class="flex flex-col gap-5">
      <For each={props.lines}>{(r) => <UsageCard result={r} name={lineName(r.lineId)} />}</For>
    </div>
  );
};

const UsageCard: Component<{ result: QuotaResult; name: string }> = (props) => {
  const r = () => props.result;
  const remainingShare = () =>
    r().remainingQuota != null && r().totalQuota ? Math.min(r().remainingQuota! / r().totalQuota!, 1) : null;

  return (
    <div class="surface flex gap-10 px-8 py-6">
      <div class="shrink-0">
        <UsageGauge
          layout="value"
          remaining={r().remainingQuota}
          used={r().usedQuota}
          usagePercentage={r().quotaPercentage}
        />
      </div>

      <div class="flex min-w-0 flex-1 flex-col">
        <h2 class="text-[20px] font-normal text-foreground">{props.name}</h2>

        <div class="mt-5 flex items-baseline justify-between text-[14px]">
          <span class="text-foreground">Main quota</span>
          <span class="text-foreground tabular-nums">
            {formatGb(r().remainingQuota)} / {formatGb(r().totalQuota)}
          </span>
        </div>
        <div class="mt-2 h-2.5 overflow-hidden rounded-full bg-border">
          <div
            class="h-full rounded-full bg-brand transition-[width] duration-500"
            style={{ width: `${(remainingShare() ?? 0) * 100}%` }}
          />
        </div>
        <div class="mt-2 text-right text-[14px] text-foreground tabular-nums">Used {formatGb(r().usedQuota)}</div>

        <div class="mt-auto grid grid-cols-4 gap-4 border-t border-border pt-4 text-[13px]">
          <Detail
            label="Usage"
            value={r().quotaPercentage != null ? `${r().quotaPercentage!.toFixed(1)}%` : '--'}
            valueClass={LEVEL_TEXT[usageLevel(r().quotaPercentage)]}
          />
          <Detail label="Balance" value={r().balance != null ? `${r().balance} EGP` : '--'} />
          <Detail label="Renews on" value={r().renewalDate ?? '--'} />
          <Detail label="Extra quota" value={formatGb(r().extraQuota)} />
        </div>
        <div class="mt-3 text-[12px] text-muted-foreground">Checked {formatShortDateTime(r().createdAt)}</div>
      </div>
    </div>
  );
};

const Detail: Component<{ label: string; value: string; valueClass?: string }> = (props) => (
  <div>
    <div class="text-muted-foreground">{props.label}</div>
    <div class={cn('text-[15px] tabular-nums', props.valueClass ?? 'text-foreground')}>{props.value}</div>
  </div>
);
