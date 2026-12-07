/**
 * Newest result per line, preferring successful ones: a line shows its last successful check and
 * falls back to its newest result only when it never succeeded (same rule as the dashboard query).
 */
export const bestPerLine = <T extends { lineId: number; status: string | null; createdAt: string }>(
  results: T[]
): Map<number, T> => {
  const best = new Map<number, T>();
  for (const r of results) {
    const current = best.get(r.lineId);
    if (!current || isBetter(r, current)) best.set(r.lineId, r);
  }
  return best;
};

const isBetter = (a: { status: string | null; createdAt: string }, b: { status: string | null; createdAt: string }) => {
  const aOk = a.status === 'success';
  const bOk = b.status === 'success';
  return aOk !== bOk ? aOk : a.createdAt > b.createdAt;
};
