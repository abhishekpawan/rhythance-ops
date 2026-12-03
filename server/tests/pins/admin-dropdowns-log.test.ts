// The admin-only trail of dropdown option changes (server/src/routes/dropdownOptions.activity.ts): every add, update
// and delete by an admin writes one `recent_activities` row, action `change_dropdown_option`, category `system`,
// with the actor's email in the metadata. The dashboard hides the `system` category, so nobody sees these as activity.
//
// Writes only touch rows this file makes (names starting "Log Test"); they and their log rows are removed at the end.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { stack, supabase } from "../support/api";
import { as } from "./module-helpers";

const BASE = "/api/dropdown-options";

const service = () => {
  const s = stack();
  return { token: s.serviceKey, key: s.serviceKey };
};
const rest = (path: string, method = "GET") =>
  supabase(`/rest/v1/${path}`, {
    ...service(),
    method,
    headers: method === "DELETE" ? { Prefer: "return=minimal" } : undefined,
  });

const logRows = async (name: string) => {
  const r = await rest(
    `recent_activities?action_type=eq.change_dropdown_option&primary_entity_name=like.${encodeURIComponent(name)}*&select=*&order=created_at.asc`
  );
  expect(r.status, r.text).toBe(200);
  return r.json as any[];
};

/** The server logs a write after it has answered, so wait for the rows to arrive. */
const waitForRows = async (name: string, count: number) => {
  for (let i = 0; i < 40; i++) {
    const rows = await logRows(name);
    if (rows.length >= count) return rows;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return logRows(name);
};

const clean = async () => {
  await rest(`client_dropdown_options?name=like.Log%20Test*`, "DELETE");
  await rest(
    `recent_activities?action_type=eq.change_dropdown_option&primary_entity_name=like.Log%20Test*`,
    "DELETE"
  );
};
beforeAll(clean);
afterAll(clean);

describe("dropdown option changes are logged for the team", () => {
  it("logs add, rename and delete with who did it, in the hidden system category", async () => {
    const made = await as("admin", BASE, {
      method: "POST",
      body: {
        listType: "subcategory_position",
        name: "Log Test One",
        displayOrder: 4,
      },
    });
    expect(made.status).toBe(201);
    const id = made.json.id as string;
    const renamed = await as("superadmin", `${BASE}/${id}`, {
      method: "PUT",
      body: { name: "Log Test Renamed" },
    });
    expect(renamed.status).toBe(200);
    const removed = await as("admin", `${BASE}/${id}`, { method: "DELETE" });
    expect(removed.status).toBe(200);

    const rows = [
      ...(await waitForRows("Log Test One", 1)),
      ...(await waitForRows("Log Test Renamed", 2)),
    ];
    expect(rows.map((r) => [r.action_verb, r.primary_entity_name])).toEqual([
      ["added", "Log Test One"],
      ["updated", "Log Test Renamed"],
      ["deleted", "Log Test Renamed"],
    ]);
    for (const row of rows) {
      expect(row).toMatchObject({
        action_type: "change_dropdown_option",
        category: "system",
        primary_entity_type: "dropdown_option",
        primary_entity_id: id,
        secondary_entity_name: "subcategory_position",
        status: "completed",
      });
      expect(row.metadata.actorEmail).toMatch(/@/);
    }
    expect(rows[1].display_message).toBe(
      'Updated subcategory_position option "Log Test One" to "Log Test Renamed"'
    );
    expect(rows[1].metadata).toMatchObject({
      before: { name: "Log Test One", displayOrder: 4 },
      after: { name: "Log Test Renamed", displayOrder: 4 },
    });
    expect(rows[2].metadata.after).toBeNull();
  });

  it("logs nothing for a refused or failed change", async () => {
    const before = (await logRows("Log Test Nope")).length;
    const refused = await as("recruiter", BASE, {
      method: "POST",
      body: { listType: "salesperson", name: "Log Test Nope" },
    });
    expect(refused.status).toBe(403);
    const invalid = await as("admin", BASE, {
      method: "POST",
      body: { listType: "no_such_list", name: "Log Test Nope" },
    });
    expect(invalid.status).toBe(400);
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect((await logRows("Log Test Nope")).length).toBe(before);
  });
});
