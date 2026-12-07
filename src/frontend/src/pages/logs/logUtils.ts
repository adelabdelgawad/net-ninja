import type { Log } from '~/types';

export type LevelFilter = 'all' | 'error' | 'warning' | 'info' | 'debug';
export type SortOrder = 'newest' | 'oldest';

export const PAGE_STEP = 100;

export const LEVEL_FILTERS: { key: LevelFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'error', label: 'Errors' },
  { key: 'warning', label: 'Warnings' },
  { key: 'info', label: 'Info' },
  { key: 'debug', label: 'Debug' },
];

export const SORT_ORDERS: { key: SortOrder; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'oldest', label: 'Oldest' },
];

export const levelKey = (log: Log): string => (log.level ?? '').toLowerCase();

export const matchesLevel = (log: Log, filter: LevelFilter): boolean =>
  filter === 'all' || levelKey(log) === filter;

export const matchesSearch = (log: Log, term: string): boolean =>
  term === '' || (log.message ?? '').toLowerCase().includes(term);

export const compareByTime = (order: SortOrder) => (a: Log, b: Log) => {
  const diff = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
  const result = diff !== 0 ? diff : a.id - b.id;
  return order === 'newest' ? -result : result;
};

export const LEVEL_STYLE: Record<string, { word: string; dot: string; text: string }> = {
  error: { word: 'Errors', dot: 'bg-destructive', text: 'text-destructive' },
  warning: { word: 'Warnings', dot: 'bg-warning', text: 'text-warning' },
  info: { word: 'Info', dot: 'bg-brand', text: 'text-brand' },
  debug: { word: 'Debug', dot: 'bg-muted-foreground', text: 'text-muted-foreground' },
};

export const levelStyle = (log: Log) =>
  LEVEL_STYLE[levelKey(log)] ?? { word: log.level ?? 'Unknown', dot: 'bg-muted-foreground', text: 'text-muted-foreground' };
