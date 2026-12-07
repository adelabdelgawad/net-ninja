import { type Component, For, Show, createMemo, createSignal } from 'solid-js';
import { ArrowDown, ArrowUp } from 'lucide-solid';
import { useSpeedTestsQuery, useLinesQuery } from '~/api/queries';
import { SegmentedTabs } from '~/components/ui/segmented-tabs';
import { compareNullsLast, nextSort, type SortDir } from '~/lib/sort';
import type { Line, SpeedTestResult } from '~/types';
import { SpeedTestPanel } from '~/pages/speed/_components/SpeedTestPanel';
import { Page } from '~/components/layout/Page';
import { LineSelect } from '~/components/ui/line-select';
import { bestPerLine } from '~/lib/results';

type SpeedLevel = 'fast' | 'moderate' | 'slow' | 'failed' | 'not_tested';
type LevelFilter = 'all' | SpeedLevel;

const LEVEL_FILTERS: { key: LevelFilter; label: string; hint: string }[] = [
  { key: 'all', label: 'All', hint: 'All active lines' },
  { key: 'fast', label: 'Fast', hint: 'Download 50 Mbps or more' },
  { key: 'moderate', label: 'Moderate', hint: 'Download 20–50 Mbps' },
  { key: 'slow', label: 'Slow', hint: 'Download under 20 Mbps' },
  { key: 'failed', label: 'Failed', hint: 'Last test failed' },
  { key: 'not_tested', label: 'Not tested', hint: 'No test yet' },
];

/** Same thresholds the speed badges used: 50+ fast, 20+ moderate, else slow. */
const speedLevel = (r: SpeedTestResult | undefined): SpeedLevel => {
  if (!r) return 'not_tested';
  if (r.status === 'failed') return 'failed';
  const down = r.downloadSpeed ?? 0;
  return down >= 50 ? 'fast' : down >= 20 ? 'moderate' : 'slow';
};

type SortKey = 'name' | 'download' | 'upload' | 'ping' | 'tested';

const SORT_OPTIONS: { key: SortKey; label: string; defaultDir: SortDir }[] = [
  { key: 'name', label: 'Line name', defaultDir: 'asc' },
  { key: 'download', label: 'Download', defaultDir: 'desc' },
  { key: 'upload', label: 'Upload', defaultDir: 'desc' },
  { key: 'ping', label: 'Ping', defaultDir: 'asc' },
  { key: 'tested', label: 'Last tested', defaultDir: 'desc' },
];

interface Row {
  line: Line;
  latest: SpeedTestResult | undefined;
}

const sortValue = (row: Row, key: SortKey): string | number | null | undefined => {
  switch (key) {
    case 'name': return row.line.name.toLowerCase();
    case 'download': return row.latest?.downloadSpeed;
    case 'upload': return row.latest?.uploadSpeed;
    case 'ping': return row.latest?.ping;
    case 'tested': return row.latest?.createdAt;
  }
};

/** Speed test page: one Speedtest-style panel per active line, with a GO button that tests it now. */
export const SpeedResults: Component = () => {
  const query = useSpeedTestsQuery({ page: 1, pageSize: 500 });
  const linesQuery = useLinesQuery();
  const [level, setLevel] = createSignal<LevelFilter>('all');
  const [lineId, setLineId] = createSignal<number | null>(null);
  const [sort, setSort] = createSignal<{ key: SortKey; dir: SortDir }>({ key: 'name', dir: 'asc' });
  const chooseSort = (opt: (typeof SORT_OPTIONS)[number]) => setSort((cur) => nextSort(cur, opt.key, opt.defaultDir));

  /** Last successful result per line (newest of any status if a line never succeeded). */
  const latestByLine = createMemo(() => bestPerLine(query.data?.items ?? []));
  const rows = createMemo<Row[]>(() =>
    (linesQuery.data ?? []).filter((l) => l.isActive).map((line) => ({ line, latest: latestByLine().get(line.id) }))
  );
  /** Narrowed by the line picker only, so level counts reflect the chosen line. */
  const byLine = createMemo(() => rows().filter((r) => lineId() == null || r.line.id === lineId()));
  const visible = createMemo(() =>
    byLine()
      .filter((r) => level() === 'all' || speedLevel(r.latest) === level())
      .sort((a, b) => compareNullsLast(sortValue(a, sort().key), sortValue(b, sort().key), sort().dir))
  );
  const countFor = (key: LevelFilter) =>
    key === 'all' ? byLine().length : byLine().filter((r) => speedLevel(r.latest) === key).length;

  return (
    <Page>
        <div class="flex items-end justify-between gap-4">
          <div>
            <h1 class="text-[22px] font-normal text-foreground">Speed test</h1>
            <p class="text-[13px] text-muted-foreground">Press GO to test a line now; the latest result per line is shown</p>
          </div>
          <Show when={rows().length > 0}>
            <LineSelect lines={rows().map((r) => r.line)} value={lineId()} onChange={setLineId} />
          </Show>
        </div>

        <Show when={rows().length > 0}>
          <div class="flex items-center gap-3">
            <span class="w-[52px] shrink-0 text-[13px] text-muted-foreground">Show</span>
            <SegmentedTabs
              class="flex-1"
              ariaLabel="Speed level"
              value={level()}
              onChange={setLevel}
              items={LEVEL_FILTERS.map((f) => ({
                key: f.key,
                title: f.hint,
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

        <div class="flex flex-col gap-5">
          <Show when={!linesQuery.isPending} fallback={<div class="surface h-[260px] animate-pulse" />}>
            <Show
              when={rows().length > 0}
              fallback={
                <div class="surface py-12 text-center text-[14px] text-muted-foreground">
                  No active lines. Add or turn on a line on the Lines page.
                </div>
              }
            >
              <Show
                when={visible().length > 0}
                fallback={
                  <div class="surface py-12 text-center text-[14px] text-muted-foreground">
                    No lines match these filters.
                  </div>
                }
              >
                {/* Iterate the stable Line objects so a refetch does not remount a panel mid-test */}
                <For each={visible().map((r) => r.line)}>
                  {(line) => <SpeedTestPanel line={line} latest={latestByLine().get(line.id)} />}
                </For>
              </Show>
            </Show>
          </Show>
        </div>
    </Page>
  );
};
