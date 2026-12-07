import { type Component, type JSX, createMemo, createSignal, For, Show } from 'solid-js';
import { A } from '@solidjs/router';
import { Wifi, Wallet, Loader2 } from 'lucide-solid';
import { showToast } from '~/components/ui/toast';
import {
  useDashboardLinesQuery,
  useExecuteTaskMutation,
  useLatestReportQuery,
  useSpeedTestHistoryQuery,
  useTasksQuery,
} from '~/api/queries';
import type { CombinedResult } from '~/types';
import { cn } from '~/lib/utils';
import { formatShortDateTime } from '~/lib/date';
import { SpeedHistoryChart } from '~/components/charts/SpeedHistoryChart';
import { UsageGauge } from '~/components/charts/UsageGauge';
import { SchedulerStatus } from '~/pages/dashboard/_components/SchedulerStatus';
import { Page } from '~/components/layout/Page';
import { btnPrimary } from '~/components/ui/form-styles';

// --- Color helpers ---

const speedColor = (speed: number | null) => {
  if (speed == null) return 'text-muted-foreground';
  if (speed > 50) return 'text-success';
  if (speed > 20) return 'text-warning';
  return 'text-destructive';
};

const pingColor = (ping: number | null) => {
  if (ping == null) return 'text-muted-foreground';
  if (ping < 50) return 'text-success';
  if (ping < 100) return 'text-warning';
  return 'text-destructive';
};

/** MyWE-style line status: a coloured dot plus plain words. */
const lineStatus = (r: CombinedResult) => {
  if (r.download == null || r.download === 0) {
    return { label: 'No connection', dot: 'bg-destructive', text: 'text-destructive' };
  }
  if (r.download > 20 && (r.usagePercentage ?? 0) < 90) {
    return { label: 'Healthy', dot: 'bg-success', text: 'text-success' };
  }
  return { label: 'Needs attention', dot: 'bg-warning', text: 'text-warning' };
};

export const Dashboard: Component = () => {
  const linesQuery = useDashboardLinesQuery();
  const resultsQuery = useLatestReportQuery();
  const historyQuery = useSpeedTestHistoryQuery();

  const results = () => resultsQuery.data ?? [];
  const historyData = () => historyQuery.data ?? [];

  // Build lineId -> name map for chart legends
  const lineNameMap = createMemo(() => {
    const map = new Map<number, string>();
    for (const line of linesQuery.data ?? []) {
      map.set(line.id, line.name);
    }
    return map;
  });

  const stats = createMemo(() => {
    const data = results();
    const downs = data.filter((r) => r.download != null).map((r) => r.download!);
    const pings = data.filter((r) => r.ping != null).map((r) => r.ping!);
    const balances = data.filter((r) => r.balance != null).map((r) => r.balance!);
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

    return {
      lines: linesQuery.data?.length ?? 0,
      healthy: data.filter((r) => lineStatus(r).label === 'Healthy').length,
      avgDown: avg(downs),
      avgPing: avg(pings),
      quotaWarnings: data.filter((r) => (r.usagePercentage ?? 0) >= 80).length,
      totalBalance: balances.length ? balances.reduce((a, b) => a + b, 0) : null,
      lowestBalance: balances.length ? Math.min(...balances) : null,
    };
  });

  const tasksQuery = useTasksQuery();
  const executeTask = useExecuteTaskMutation();
  const [checking, setChecking] = createSignal(false);

  /** Full check = run every active task now, through the same path as "Run now" on the Tasks page. */
  const runFullCheck = async () => {
    const tasks = (tasksQuery.data ?? []).filter((t) => t.isActive && t.status !== 'running');
    if (tasks.length === 0) {
      showToast({
        title: 'No active tasks to run',
        description: 'Create or turn on a task on the Tasks page first.',
        variant: 'warning',
        duration: 4000,
      });
      return;
    }
    setChecking(true);
    showToast({ title: 'Full check started', description: `Running ${tasks.length} task(s)…`, duration: 3000 });
    let failed = 0;
    // One task at a time, so quota-check browser sessions don't compete for the same lines.
    for (const task of tasks) {
      try {
        const result = await executeTask.mutateAsync({ id: task.id });
        if (result.status === 'failed') failed += 1;
      } catch {
        failed += 1;
      }
    }
    setChecking(false);
    showToast({
      title: failed === 0 ? 'Full check finished' : 'Full check finished with problems',
      description: failed === 0 ? `All ${tasks.length} task(s) completed.` : `${failed} of ${tasks.length} task(s) failed. See the Tasks page.`,
      variant: failed === 0 ? 'success' : 'warning',
      duration: 5000,
    });
  };

  return (
    <Page>
        {/* Row 1: overview (MyWE "Welcome") + balance hero */}
        <div class="grid grid-cols-3 gap-5">
          <OverviewCard stats={stats()} checking={checking()} onRunFullCheck={runFullCheck} />
          <BalanceCard total={stats().totalBalance} lowest={stats().lowestBalance} />
        </div>

        {/* Row 2: usage per line */}
        <Section title="Usage overview" action={{ label: 'Usage details', href: '/quota' }}>
          <Show
            when={!resultsQuery.isPending || results().length > 0}
            fallback={
              <div class="grid grid-cols-2 gap-4">
                <For each={[1, 2]}>{() => <SkeletonCard />}</For>
              </div>
            }
          >
            <Show
              when={results().length > 0}
              fallback={
                <div class="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Wifi class="h-10 w-10 mb-3 text-brand opacity-60" />
                  <p class="text-[15px] text-foreground">No results yet</p>
                  <p class="text-[13px] mt-1">Run a full check to see each line's usage here</p>
                </div>
              }
            >
              <div class="grid grid-cols-2 gap-4">
                <For each={results()}>{(line) => <LineCard line={line} />}</For>
              </div>
            </Show>
          </Show>
        </Section>

        {/* Row 3: speed history */}
        <Show when={historyData().length > 0}>
          <Section title="Speed history" action={{ label: 'Speed details', href: '/speed' }}>
            <div class="grid grid-cols-2 gap-4">
              <SpeedHistoryChart
                results={historyData()}
                lineNames={lineNameMap()}
                field="downloadSpeed"
                label="Download"
              />
              <SpeedHistoryChart
                results={historyData()}
                lineNames={lineNameMap()}
                field="uploadSpeed"
                label="Upload"
              />
            </div>
          </Section>
        </Show>

        {/* Row 4: scheduler health */}
        <SchedulerStatus />
    </Page>
  );
};

// --- Page sections ---

type DashboardStats = {
  lines: number;
  healthy: number;
  avgDown: number | null;
  avgPing: number | null;
  quotaWarnings: number;
  totalBalance: number | null;
  lowestBalance: number | null;
};

const formatEgp = (value: number) =>
  value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** MyWE "Welcome" card: headline facts on the left, plan-style facts on the right. */
const OverviewCard: Component<{ stats: DashboardStats; checking: boolean; onRunFullCheck: () => void }> = (
  props
) => (
  <div class="surface col-span-2 flex gap-6 px-6 py-5">
    <div class="flex min-w-0 flex-1 flex-col">
      <h1 class="text-[20px] font-normal text-foreground">Network overview</h1>
      <p class="mt-3 text-[13px] text-muted-foreground">You are monitoring</p>
      <div class="mt-1 flex items-baseline gap-2">
        <span class="text-[28px] leading-none text-brand tabular-nums">{props.stats.lines}</span>
        <span class="text-[15px] text-foreground">internet lines</span>
        <span class="ml-1 flex items-center gap-1.5 text-[12px] text-success">
          <span class="h-2 w-2 rounded-full bg-success" />
          {props.stats.healthy} healthy
        </span>
      </div>
      <div class="mt-auto flex items-center gap-3 pt-5">
        <button
          type="button"
          class={cn(btnPrimary, 'disabled:cursor-wait')}
          disabled={props.checking}
          onClick={props.onRunFullCheck}
        >
          <Show when={props.checking}>
            <Loader2 class="h-3.5 w-3.5 animate-spin" />
          </Show>
          {props.checking ? 'Checking…' : 'Run full check'}
        </button>
        <A href="/lines" class="text-[13px] text-foreground underline underline-offset-2 hover:text-brand">
          Manage lines
        </A>
      </div>
    </div>
    <div class="w-px bg-border" />
    <div class="grid w-[260px] shrink-0 grid-cols-2 content-center gap-x-4 gap-y-4">
      <Fact label="Average download" value={props.stats.avgDown} unit="Mbps" class={speedColor(props.stats.avgDown)} />
      <Fact label="Average ping" value={props.stats.avgPing} unit="ms" class={pingColor(props.stats.avgPing)} />
      <Fact
        label="Quota warnings"
        text={props.stats.quotaWarnings === 0 ? 'None' : String(props.stats.quotaWarnings)}
        class={props.stats.quotaWarnings === 0 ? 'text-success' : 'text-warning'}
      />
      <Fact
        label="Need attention"
        text={String(props.stats.lines - props.stats.healthy)}
        class={props.stats.lines === props.stats.healthy ? 'text-success' : 'text-warning'}
      />
    </div>
  </div>
);

const Fact: Component<{ label: string; value?: number | null; unit?: string; text?: string; class?: string }> = (
  props
) => (
  <div>
    <div class="text-[12px] text-muted-foreground">{props.label}</div>
    <div class={cn('text-[18px] tabular-nums', props.class ?? 'text-brand')}>
      {props.text ?? (props.value != null ? props.value.toFixed(1) : '--')}
      <Show when={props.unit && props.value != null}>
        <span class="ml-1 text-[12px] text-muted-foreground">{props.unit}</span>
      </Show>
    </div>
  </div>
);

/** MyWE "Current balance" hero tile: purple → magenta gradient with a large faded wallet mark. */
const BalanceCard: Component<{ total: number | null; lowest: number | null }> = (props) => (
  <div class="relative overflow-hidden rounded-lg bg-gradient-to-br from-brand to-brand-2 px-6 py-5 text-white">
    <Wallet class="pointer-events-none absolute -bottom-6 -right-4 h-36 w-36 opacity-15" strokeWidth={1.5} />
    <div class="text-[17px]">Total balance</div>
    <div class="mt-1 flex items-baseline gap-1.5">
      <span class="text-[26px] tabular-nums">{props.total != null ? formatEgp(props.total) : '--'}</span>
      <span class="text-[13px] opacity-85">EGP</span>
    </div>
    <div class="mt-1 text-[13px] opacity-85">
      {props.lowest != null ? `Lowest line: ${formatEgp(props.lowest)} EGP` : 'No balance checked yet'}
    </div>
    <A
      href="/quota"
      class="mt-5 inline-block rounded bg-white px-4 py-1.5 text-[13px] text-brand transition-colors hover:bg-white/90"
    >
      View usage
    </A>
  </div>
);

/** A titled white section with an optional MyWE-style action button on the right. */
const Section: Component<{ title: string; action?: { label: string; href: string }; children: JSX.Element }> = (
  props
) => (
  <section class="surface px-6 py-5">
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-[18px] font-normal text-foreground">{props.title}</h2>
      <Show when={props.action}>
        <A
          href={props.action!.href}
          class="rounded bg-primary px-3.5 py-1.5 text-[13px] text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {props.action!.label}
        </A>
      </Show>
    </div>
    {props.children}
  </section>
);

// --- Line Card ---

const LineCard: Component<{ line: CombinedResult }> = (props) => {
  const l = () => props.line;
  const status = () => lineStatus(l());

  return (
    <div class="flex flex-col rounded-lg border border-brand/25 px-5 pb-4 pt-4">
      {/* Header: line name, provider and status in plain words */}
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="truncate text-[16px] text-foreground">{l().name}</div>
          <div class="text-[13px] text-muted-foreground">
            {l().isp}
            <Show when={l().lineNumber}> · {l().lineNumber}</Show>
          </div>
        </div>
        <span class={cn('flex shrink-0 items-center gap-1.5 text-[12px]', status().text)}>
          <span class={cn('h-2 w-2 rounded-full', status().dot)} />
          {status().label}
        </span>
      </div>

      {/* Usage gauge */}
      <div class="my-3">
        <UsageGauge
          remaining={l().dataRemaining}
          used={l().dataUsed}
          usagePercentage={l().usagePercentage}
        />
      </div>

      {/* Balance tile (MyWE gradient) and renewal date */}
      <div class="grid grid-cols-2 gap-3">
        <div class="rounded-md bg-gradient-to-r from-brand to-brand-2 px-3 py-2.5 text-white">
          <div class="text-[12px] opacity-85">Current balance</div>
          <div class="text-[17px] tabular-nums">
            {l().balance != null ? l().balance : '--'}
            <span class="ml-1 text-[12px] opacity-85">EGP</span>
          </div>
        </div>
        <div class="rounded-md bg-secondary px-3 py-2.5">
          <div class="text-[12px] text-muted-foreground">Renews on</div>
          <div class="text-[15px] text-foreground tabular-nums">{l().renewalDate ?? '--'}</div>
        </div>
      </div>

      {/* Latest speed test */}
      <div class="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
        <Metric label="Download" value={l().download} unit="Mbps" valueClass={speedColor(l().download)} />
        <Metric label="Upload" value={l().upload} unit="Mbps" />
        <Metric label="Ping" value={l().ping} unit="ms" valueClass={pingColor(l().ping)} />
      </div>

      <Show when={l().lastUpdated}>
        <div class="mt-3 text-[12px] text-muted-foreground">
          Updated {formatShortDateTime(l().lastUpdated!)}
        </div>
      </Show>
    </div>
  );
};

// --- Metric ---

const Metric: Component<{
  label: string;
  value: number | null;
  unit: string;
  valueClass?: string;
}> = (props) => (
  <div>
    <div class="text-[12px] text-muted-foreground">{props.label}</div>
    <div class="flex items-baseline gap-1">
      <span class={cn('text-[16px] tabular-nums', props.valueClass ?? 'text-foreground')}>
        {props.value != null ? props.value.toFixed(1) : '--'}
      </span>
      <span class="text-[12px] text-muted-foreground">{props.unit}</span>
    </div>
  </div>
);

// --- Skeleton ---

const SkeletonCard: Component = () => (
  <div class="flex animate-pulse flex-col rounded-lg border border-border px-5 pb-4 pt-4">
    <div class="flex items-center justify-between">
      <div class="space-y-1.5">
        <div class="h-4 w-28 rounded bg-muted" />
        <div class="h-3 w-20 rounded bg-muted" />
      </div>
      <div class="h-3 w-16 rounded bg-muted" />
    </div>
    <div class="mx-auto my-4 h-[140px] w-[140px] rounded-full border-[10px] border-muted" />
    <div class="grid grid-cols-2 gap-3">
      <div class="h-[54px] rounded-md bg-muted" />
      <div class="h-[54px] rounded-md bg-muted" />
    </div>
    <div class="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
      <div class="h-8 rounded bg-muted" />
      <div class="h-8 rounded bg-muted" />
      <div class="h-8 rounded bg-muted" />
    </div>
  </div>
);
