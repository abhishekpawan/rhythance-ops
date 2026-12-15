import { describe, expect, it } from "vitest";
import { ID_BATCH, selectInBatches } from "../../src/routes/reports/idBatches";

// Report lookups by id are sent in batches (inbox 156, same cause as 153): one query naming several hundred ids
// fails because the database echoes it in a reply header over Node's 16 KB limit.

const ids = (n: number) => Array.from({ length: n }, (_, i) => `id-${i}`);

describe("selectInBatches", () => {
  it("asks for at most ID_BATCH ids at a time and joins every row", async () => {
    const asked: string[][] = [];
    const { data, error } = await selectInBatches(ids(250), async (batch) => {
      asked.push(batch);
      return { data: batch.map((id) => ({ id })), error: null };
    });
    expect(error).toBeNull();
    expect(asked.map((b) => b.length)).toEqual([ID_BATCH, ID_BATCH, 50]);
    expect(data.map((r) => r.id)).toEqual(ids(250));
  });

  it("sends no request for no ids", async () => {
    let calls = 0;
    const { data, error } = await selectInBatches(
      new Set<string>(),
      async () => {
        calls++;
        return { data: [], error: null };
      }
    );
    expect(calls).toBe(0);
    expect(data).toEqual([]);
    expect(error).toBeNull();
  });

  it("stops at the first error and answers no rows with it, as one failed query did", async () => {
    let calls = 0;
    const failure = { message: "fetch failed" };
    const { data, error } = await selectInBatches(ids(300), async (batch) => {
      calls++;
      return calls === 2
        ? { data: null, error: failure }
        : { data: batch.map((id) => ({ id })), error: null };
    });
    expect(calls).toBe(2);
    expect(data).toEqual([]);
    expect(error).toBe(failure);
  });

  it("takes ids as supabase-js does: repeats dropped, undefined as none", async () => {
    const asked: string[][] = [];
    await selectInBatches(["a", "b", "a"], async (batch) => {
      asked.push(batch);
      return { data: [], error: null };
    });
    expect(asked).toEqual([["a", "b"]]);
    const { data, error } = await selectInBatches(undefined, async () => ({
      data: [{ id: "x" }],
      error: null,
    }));
    expect(data).toEqual([]);
    expect(error).toBeNull();
  });

  it("treats a batch with null data and no error as no rows", async () => {
    const { data } = await selectInBatches(ids(3), async () => ({
      data: null,
      error: null,
    }));
    expect(data).toEqual([]);
  });
});
