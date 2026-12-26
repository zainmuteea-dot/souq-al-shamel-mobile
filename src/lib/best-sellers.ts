export type SalesRow = { product_id: string; quantity_sold: number | string | null };

/** Map product id -> delivered quantity sold. */
export function salesMap(rows: SalesRow[] | null | undefined): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of rows ?? []) {
    const n = Number(r.quantity_sold);
    if (r.product_id && Number.isFinite(n) && n > 0) m.set(r.product_id, n);
  }
  return m;
}

/** Most sold first; ties (including all-zero) fall back to newest first. */
export function sortByBestSelling<T extends { id: string; created_at: string; sold?: number | undefined }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (b.sold ?? 0) - (a.sold ?? 0) || Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}
