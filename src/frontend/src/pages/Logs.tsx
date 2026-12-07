import { type Component, For, Show, createMemo, createSignal } from 'solid-js';
import { useLogsQuery, useLinesQuery } from '~/api/queries';
import { Page, PageHeader } from '~/components/layout/Page';
import { LineSelect } from '~/components/ui/line-select';
import { SegmentedTabs } from '~/components/ui/segmented-tabs';
import { btnPrimary, inputClass } from '~/components/ui/form-styles';
import { LogRow } from '~/pages/logs/LogRow';
import {
  LEVEL_FILTERS,
  PAGE_STEP,
  SORT_ORDERS,
  compareByTime,
  matchesLevel,
  matchesSearch,
  type LevelFilter,
  type SortOrder,
} from '~/pages/logs/logUtils';

/** Logs page: application activity filtered by level, line and message text. */
export const Logs: Component = () => {
  const query = useLogsQuery({ page: 1, pageSize: 500 });
  const linesQuery = useLinesQuery();
  const [level, setLevel] = createSignal<LevelFilter>('all');
  const [order, setOrder] = createSignal<SortOrder>('newest');
  const [lineId, setLineId] = createSignal<number | null>(null);
  const [search, setSearch] = createSignal('');
  const [limit, setLimit] = createSignal(PAGE_STEP);

  const lineNames = createMemo(() => new Map((linesQuery.data ?? []).map((l) => [l.id, l.name])));
  const term = () => search().trim().toLowerCase();

  /** Narrowed by line and search only, so level counts reflect them. */
  const base = createMemo(() =>
    (query.data?.items ?? []).filter((l) => (lineId() == null || l.lineId === lineId()) && matchesSearch(l, term()))
  );
  const matching = createMemo(() => base().filter((l) => matchesLevel(l, level())).sort(compareByTime(order())));
  const shown = createMemo(() => matching().slice(0, limit()));
  const countFor = (key: LevelFilter) => base().filter((l) => matchesLevel(l, key)).length;
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setLimit(PAGE_STEP);
  };

  return (
    <Page>
      <PageHeader
        title="Logs"
        subtitle="Application activity and errors"
        actions={<LineSelect lines={linesQuery.data ?? []} value={lineId()} onChange={reset(setLineId)} />}
      />

      <div class="flex items-center gap-3">
        <span class="w-[52px] shrink-0 text-[13px] text-muted-foreground">Show</span>
        <SegmentedTabs
          class="flex-1"
          ariaLabel="Log level"
          value={level()}
          onChange={reset(setLevel)}
          items={LEVEL_FILTERS.map((f) => ({
            key: f.key,
            label: (
              <>
                {f.label}
                <span class="tabular-nums opacity-75">{countFor(f.key)}</span>
              </>
            ),
          }))}
        />
        <input
          type="search"
          aria-label="Search messages"
          placeholder="Search messages"
          class={`${inputClass} !w-[280px] shrink-0`}
          value={search()}
          onInput={(e) => reset(setSearch)(e.currentTarget.value)}
        />
      </div>
      <div class="-mt-2 flex items-center gap-3">
        <span class="w-[52px] shrink-0 text-[13px] text-muted-foreground">Sort by</span>
        <SegmentedTabs
          class="flex-1"
          ariaLabel="Sort by"
          value={order()}
          onChange={setOrder}
          items={SORT_ORDERS.map((o) => ({ key: o.key, label: o.label }))}
        />
      </div>

      <Show when={!query.isPending} fallback={<div class="surface h-[300px] animate-pulse" />}>
        <Show
          when={shown().length > 0}
          fallback={
            <div class="surface py-12 text-center text-[14px] text-muted-foreground">
              {query.error ? `Could not load logs: ${query.error.message}` : 'No logs match these filters.'}
            </div>
          }
        >
          <ul class="surface overflow-hidden">
            <For each={shown()}>{(log) => <LogRow log={log} lineName={log.lineId != null ? (lineNames().get(log.lineId) ?? `Line ${log.lineId}`) : null} />}</For>
          </ul>
          <Show when={matching().length > shown().length}>
            <div class="flex justify-center">
              <button type="button" class={btnPrimary} onClick={() => setLimit((n) => n + PAGE_STEP)}>
                Show more
              </button>
            </div>
          </Show>
        </Show>
      </Show>
    </Page>
  );
};
