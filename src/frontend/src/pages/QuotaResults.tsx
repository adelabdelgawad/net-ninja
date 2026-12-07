import { type Component, Show, createMemo, createSignal } from 'solid-js';
import { ArrowDown, ArrowUp, Gauge } from 'lucide-solid';
import type { QuotaResult } from '~/types';
import { useQuotaResultsQuery, useLinesQuery } from '~/api/queries';
import { SegmentedTabs } from '~/components/ui/segmented-tabs';
import { compareNullsLast, nextSort, type SortDir } from '~/lib/sort';
import {
  UsageOverview,
  latestPerLine,
  usageLevel,
  type UsageLevel,
} from '~/pages/quota/_components/UsageOverview';
import { Page } from '~/components/layout/Page';
import { LineSelect } from '~/components/ui/line-select';

type LevelFilter = 'all' | UsageLevel;

const LEVEL_FILTERS: { key: LevelFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'critical', label: 'Critical' },
  { key: 'warning', label: 'Warning' },
  { key: 'healthy', label: 'Healthy' },
  { key: 'no_data', label: 'No data' },
];

const LEVEL_HINT: Record<LevelFilter, string> = {
  all: 'All lines',
  critical: 'Used 90% or more',
  warning: 'Used 70–90%',
  healthy: 'Used under 70%',
  no_data: 'Usage not read',
};

type SortKey = 'name' | 'remaining' | 'usage' | 'balance' | 'renewal' | 'checked';

const SORT_OPTIONS: { key: SortKey; label: string; defaultDir: SortDir }[] = [
  { key: 'name', label: 'Line name', defaultDir: 'asc' },
  { key: 'remaining', label: 'Remaining', defaultDir: 'asc' },
  { key: 'usage', label: 'Usage %', defaultDir: 'desc' },
  { key: 'balance', label: 'Balance', defaultDir: 'asc' },
  { key: 'renewal', label: 'Renewal', defaultDir: 'asc' },
  { key: 'checked', label: 'Last checked', defaultDir: 'desc' },
];

/** Sort value per key; missing values always sort last. */
const sortValue = (r: QuotaResult, key: SortKey, name: string): string | number | null => {
  switch (key) {
    case 'name': return name.toLowerCase();
    case 'remaining': return r.remainingQuota;
    case 'usage': return r.quotaPercentage;
    case 'balance': return r.balance;
    case 'renewal': return r.renewalDate;
    case 'checked': return r.createdAt;
  }
};

const compareRows = (key: SortKey, dir: SortDir, nameOf: (id: number) => string) =>
  (a: QuotaResult, b: QuotaResult) =>
    compareNullsLast(sortValue(a, key, nameOf(a.lineId)), sortValue(b, key, nameOf(b.lineId)), dir);

/** Usage page (MyWE "usage details"): latest quota check per line, filterable by level and line. */
export const QuotaResults: Component = () => {
  // Recent checks; only the newest one per line is shown
  const query = useQuotaResultsQuery({ page: 1, pageSize: 500 });
  const linesQuery = useLinesQuery();
  const [level, setLevel] = createSignal<LevelFilter>('all');
  const [lineId, setLineId] = createSignal<number | null>(null);
  const [sort, setSort] = createSignal<{ key: SortKey; dir: SortDir }>({ key: 'name', dir: 'asc' });
  const chooseSort = (opt: (typeof SORT_OPTIONS)[number]) => setSort((cur) => nextSort(cur, opt.key, opt.defaultDir));

  const lineNameMap = createMemo(() => {
    const map = new Map<number, string>();
    for (const line of linesQuery.data ?? []) {
      map.set(line.id, line.name);
    }
    return map;
  });

  const latest = createMemo(() => latestPerLine(query.data?.items ?? [], lineNameMap()));
  /** Lines narrowed by the line picker only, so level counts reflect the chosen line. */
  const byLine = createMemo(() => latest().filter((r) => lineId() == null || r.lineId === lineId()));
  const visible = createMemo(() => {
    const nameOf = (id: number) => lineNameMap().get(id) ?? `Line ${id}`;
    return byLine()
      .filter((r) => level() === 'all' || usageLevel(r.quotaPercentage) === level())
      .sort(compareRows(sort().key, sort().dir, nameOf));
  });
  const countFor = (key: LevelFilter) =>
    key === 'all' ? byLine().length : byLine().filter((r) => usageLevel(r.quotaPercentage) === key).length;

  return (
    <Page>
        <div class="flex items-end justify-between gap-4">
          <div>
            <h1 class="text-[22px] font-normal text-foreground">Usage</h1>
            <p class="text-[13px] text-muted-foreground">Remaining quota per line, from the latest check</p>
          </div>

          <Show when={latest().length > 0}>
            <div class="flex items-center gap-3">
              <LineSelect lines={latest().map((r) => ({ id: r.lineId, name: lineNameMap().get(r.lineId) ?? `Line ${r.lineId}` }))} value={lineId()} onChange={setLineId} />
            </div>
          </Show>
        </div>

        <Show when={latest().length > 0}>
          <div class="flex items-center gap-3">
            <span class="w-[52px] shrink-0 text-[13px] text-muted-foreground">Show</span>
            <SegmentedTabs
              class="flex-1"
              ariaLabel="Usage level"
              value={level()}
              onChange={setLevel}
              items={LEVEL_FILTERS.map((f) => ({
                key: f.key,
                title: LEVEL_HINT[f.key],
                label: (
                  <>
                    {f.label}
                    <span class="tabular-nums opacity-75">{countFor(f.key)}</span>
                  </>
                ),
              }))}
            />
          </div>
          <div class="-mt-2 flex items-center gap-3">
            <span class="w-[52px] shrink-0 text-[13px] text-muted-foreground">Sort by</span>
            <SegmentedTabs
              class="flex-1"
              ariaLabel="Sort by"
              value={sort().key}
              onChange={(key) => chooseSort(SORT_OPTIONS.find((o) => o.key === key)!)}
              items={SORT_OPTIONS.map((opt) => ({
                key: opt.key,
                label: (
                  <>
                    {opt.label}
                    <Show when={sort().key === opt.key}>
                      {sort().dir === 'asc' ? <ArrowUp class="h-3.5 w-3.5" /> : <ArrowDown class="h-3.5 w-3.5" />}
                    </Show>
                  </>
                ),
              }))}
            />
          </div>
        </Show>

        <div>
          <Show when={!query.isPending} fallback={<div class="surface h-[300px] animate-pulse" />}>
            <Show when={latest().length > 0} fallback={<EmptyState error={query.error?.message} />}>
              <Show
                when={visible().length > 0}
                fallback={
                  <div class="surface py-12 text-center text-[14px] text-muted-foreground">
                    No lines match these filters.
                  </div>
                }
              >
                <UsageOverview lines={visible()} lineNames={lineNameMap()} />
              </Show>
            </Show>
          </Show>
        </div>
    </Page>
  );
};

const EmptyState: Component<{ error?: string }> = (props) => (
  <div class="surface flex flex-col items-center justify-center py-16 text-muted-foreground">
    <Gauge class="mb-3 h-10 w-10 text-brand opacity-60" strokeWidth={1.5} />
    <p class="text-[15px] text-foreground">No usage checked yet</p>
    <p class="mt-1 text-[13px]">
      {props.error ? `Could not load usage: ${props.error}` : 'Run a quota check task to see each line here.'}
    </p>
  </div>
);
