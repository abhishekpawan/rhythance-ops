// The keys a position or draft body may carry (R-8b step 2a, inbox 128): pure functions, no database.
import { describe, expect, it } from "vitest";
import {
  DRAFT_BODY_KEYS,
  keepKeys,
  POSITION_BODY_KEYS,
} from "../../src/services/position.bodyKeys";

describe("the lists", () => {
  it("40 keys for a position, 40 for a draft, none twice", () => {
    expect(POSITION_BODY_KEYS).toHaveLength(40);
    expect(DRAFT_BODY_KEYS).toHaveLength(40);
    expect(new Set(POSITION_BODY_KEYS).size).toBe(40);
    expect(new Set(DRAFT_BODY_KEYS).size).toBe(40);
  });

  it("a draft takes the position's keys without isSubcategory and with isDraft", () => {
    expect(DRAFT_BODY_KEYS).not.toContain("isSubcategory");
    expect(DRAFT_BODY_KEYS).toContain("isDraft");
    expect(POSITION_BODY_KEYS).not.toContain("isDraft");
    for (const key of POSITION_BODY_KEYS)
      if (key !== "isSubcategory") expect(DRAFT_BODY_KEYS).toContain(key);
  });

  it("the columns the server sets itself are on neither list", () => {
    for (const key of [
      "id",
      "createdAt",
      "createdByUserId",
      "updatedAt",
      "updatedByUserId",
      "lastUpdated",
      "assignedJobseekers",
      "jobEmbedding",
      "subcategoryGroupId",
      "isPrimarySubcategory",
      "clientName",
    ]) {
      expect(POSITION_BODY_KEYS, key).not.toContain(key);
      expect(DRAFT_BODY_KEYS, key).not.toContain(key);
    }
  });
});

describe("keepKeys", () => {
  it("keeps the allowed keys with their values as they are and drops every other key", () => {
    const documentsRequired = { id: "kept", sin: true };
    const body = {
      title: "t",
      documentsRequired,
      id: "1",
      createdByUserId: "2",
      created_by_user_id: "3",
      bogus: 1,
    };
    const kept = keepKeys(body, POSITION_BODY_KEYS);
    expect(kept).toEqual({ title: "t", documentsRequired });
    expect(kept.documentsRequired).toBe(documentsRequired);
    expect(body.id).toBe("1");
  });

  it("an empty body stays empty; a key written as the prototype is dropped", () => {
    expect(keepKeys({}, POSITION_BODY_KEYS)).toEqual({});
    const body = JSON.parse('{"__proto__": {"x": 1}, "title": "t"}');
    const kept = keepKeys(body, POSITION_BODY_KEYS);
    expect(Object.keys(kept)).toEqual(["title"]);
    expect(Object.getPrototypeOf(kept)).toBe(Object.prototype);
  });
});
