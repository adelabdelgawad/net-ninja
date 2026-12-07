import { type Component, createMemo, For, Show } from 'solid-js';
import { useSchedulerStatusQuery, useServiceStatusQuery } from '~/api/queries';
import { formatShortDateTime } from '~/lib/date';
import { cn } from '~/lib/utils';

// Jobs we surface, in display order. Names must match the backend
// `last_success:<job>` markers written by the cron jobs.
const TRACKED_JOBS: { key: string; label: string }[] = [
  { key: 'quota_check', label: 'Quota check' },
  { key: 'speed_test', label: 'Speed test' },
  { key: 'cleanup', label: 'Cleanup' },
];

/** Relative "Xm/h/d ago" for a timestamp, or null if absent/invalid. */
function timeAgo(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return null;
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/** Hours since a timestamp, or null. */
function hoursSince(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return null;
  return (Date.now() - ts) / 3600000;
}

// Generic staleness palette (matches the dashboard's existing colors).
const freshnessColor = (hours: number | null): string => {
  if (hours == null) return 'text-muted-foreground';
  if (hours < 28) return 'text-success';
  if (hours < 52) return 'text-warning';
  return 'text-destructive';
};

const statusDot = (status: string): string => {
  if (status === 'running') return 'bg-success';
  if (status === 'idle') return 'bg-warning';
  return 'bg-muted-foreground/40';
};

const lockHolderLabel = (holder: string | null): string => {
  if (holder === 'service') return 'Windows Service';
  if (holder === 'desktop') return 'Desktop App';
  return '—';
};

/**
 * SchedulerStatus — dashboard panel surfacing scheduler liveness and the
 * per-job last-success markers (and Windows service install/run state), so an
 * operator can see at a glance whether scheduled work is actually happening.
 */
export const SchedulerStatus: Component = () => {
  const schedulerQuery = useSchedulerStatusQuery();
  const serviceQuery = useServiceStatusQuery();

  const sched = () => schedulerQuery.data;
  const svc = () => serviceQuery.data;

  const statusLabel = createMemo(() => {
    const s = sched()?.status ?? 'unknown';
    return s.charAt(0).toUpperCase() + s.slice(1);
  });

  // One-line description of how scheduling is being managed.
  const ownerLine = createMemo(() => {
    const service = svc();
    if (service?.installed) {
      const ver = service.version ? ` v${service.version}` : '';
      return `Windows Service${ver} · ${service.running ? 'running' : 'stopped'}`;
    }
    const holder = sched()?.lockHolder;
    if (holder === 'desktop') return 'Desktop-managed (service not installed)';
    return 'Service not installed';
  });

  return (
    <div class="surface px-5 py-4">
      {/* Header: scheduler state in plain words */}
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <span class="text-[17px] text-foreground">Scheduler</span>
          <span class="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span class={cn('h-2 w-2 rounded-full flex-shrink-0', statusDot(sched()?.status ?? 'unknown'))} />
            {statusLabel()}
          </span>
        </div>
        <Show when={sched()?.lastHeartbeat}>
          <span class="text-[12px] text-muted-foreground flex-shrink-0">
            Last heartbeat {timeAgo(sched()!.lastHeartbeat)}
          </span>
        </Show>
      </div>
      <div class="mt-0.5 text-[13px] text-muted-foreground truncate">
        {ownerLine()}
        <Show when={sched()?.lockHolder}> · lock held by {lockHolderLabel(sched()!.lockHolder)}</Show>
      </div>

      {/* Per-job last successful runs */}
      <div class="mt-4 grid grid-cols-3 gap-4 border-t border-border pt-3">
        <For each={TRACKED_JOBS}>
          {(job) => {
            const ts = () => sched()?.lastRuns?.[job.key] ?? null;
            const rel = () => timeAgo(ts());
            return (
              <div>
                <div class="text-[12px] text-muted-foreground">{job.label}</div>
                <div
                  class={cn('text-[15px] tabular-nums', freshnessColor(hoursSince(ts())))}
                  title={ts() ? formatShortDateTime(ts()) : 'No successful run recorded'}
                >
                  {rel() ?? 'Never'}
                </div>
              </div>
            );
          }}
        </For>
      </div>
    </div>
  );
};
