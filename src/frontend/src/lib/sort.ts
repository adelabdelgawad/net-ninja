export type SortDir = 'asc' | 'desc';

/** Compare two sort values; null or undefined always sorts last, whatever the direction. */
export const compareNullsLast = (
  va: string | number | null | undefined,
  vb: string | number | null | undefined,
  dir: SortDir
): number => {
  if (va == null || vb == null) return va == null ? (vb == null ? 0 : 1) : -1;
  const order = va < vb ? -1 : va > vb ? 1 : 0;
  return dir === 'asc' ? order : -order;
};

/** Toggle direction when the same key is picked again, else switch to the key's default direction. */
export const nextSort = <K extends string>(cur: { key: K; dir: SortDir }, key: K, defaultDir: SortDir) =>
  cur.key === key ? { key, dir: (cur.dir === 'asc' ? 'desc' : 'asc') as SortDir } : { key, dir: defaultDir };
