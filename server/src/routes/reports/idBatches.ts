/**
 * Ids per request. The database echoes the whole query back in a reply header (Content-Location) and Node refuses
 * reply headers over 16 KB, so one `.in()` naming several hundred ids fails with "fetch failed" (inbox 153, 156).
 */
export const ID_BATCH = 100;

type Rows<T> = { data: T[] | null; error: unknown };

/**
 * Runs `query` once per batch of `ids` and joins the rows. For lookups whose rows go into a map: the joined rows
 * are in batch order, not in one query's order. Ids are taken as supabase-js `.in()` takes them (repeats dropped,
 * null or undefined as none). No ids: no request, no rows. An error stops it and answers no rows with that error,
 * as one failed query did.
 */
export async function selectInBatches<T>(
  ids: Iterable<string> | null | undefined,
  query: (batch: string[]) => PromiseLike<Rows<T>>
): Promise<{ data: T[]; error: unknown }> {
  const all = Array.from(new Set(ids ?? []));
  const data: T[] = [];
  for (let i = 0; i < all.length; i += ID_BATCH) {
    const { data: rows, error } = await query(all.slice(i, i + ID_BATCH));
    if (error) return { data: [], error };
    data.push(...(rows || []));
  }
  return { data, error: null };
}
