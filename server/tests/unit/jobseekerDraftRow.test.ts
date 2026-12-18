// R-9b step 4 (inbox 179): the columns a draft save writes, once, for the staff routes and a jobseeker's own draft.
import { describe, expect, it } from "vitest";
import {
  draftChangeColumns,
  draftNewColumns,
} from "../../src/services/jobseeker.draftRow.js";

const NOW = "2026-11-17T15:00:00.000Z";

describe("the columns of a draft save", () => {
  it("a change writes the form, the step, the address and who changed it when, and nothing of who made it", () => {
    expect(
      draftChangeColumns("u1", { firstName: "Sam" }, 3, "sam@example.test", NOW)
    ).toEqual({
      form_data: { firstName: "Sam" },
      last_updated: NOW,
      current_step: 3,
      email: "sam@example.test",
      updated_at: NOW,
      updated_by_user_id: "u1",
    });
  });

  it("a new draft adds its owner and who made it, with one moment for every time column", () => {
    expect(draftNewColumns("u1", { a: 1 }, 1, null, NOW)).toEqual({
      user_id: "u1",
      form_data: { a: 1 },
      last_updated: NOW,
      current_step: 1,
      email: null,
      updated_at: NOW,
      updated_by_user_id: "u1",
      created_at: NOW,
      created_by_user_id: "u1",
    });
  });
});
