// API pins for the three client draft writes (R-6, recorded on the code as it is, before the split):
//   POST /api/clients/draft        a new draft, any keys of the form, nothing required
//   PUT /api/clients/draft/:id     change a draft (the route is `/draft/:id?`: with no id it is taken by PUT /:id)
//   DELETE /api/clients/draft/:id  delete a draft, any draft (drafts are shared, inbox 94)
//
// All three are `authorizeExactRoles` with the four roles the Draft Clients screens are offered to (admin,
// recruiter_manager, accountant_manager, recruiter_director; the super admin is an admin): those five accounts, the
// recruiter, the bookkeeper, sales and a jobseeker get 403 (since DEV-8, inbox 93). The create and the update turn every key of the body into a
// column name (camelCase to snake_case), so a key that is not a column is a 500. Drafts are shared (inbox 94, R-6b):
// the update and the delete do not look at whose draft it is, the read by id neither; the creator stays the person who
// made it (a creator in the body of an update is ignored) and the changer is the caller.
//
// Writes only on drafts this file makes; every draft is removed in `beforeAll` and `afterAll` (the test database has
// none of its own).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAFF } from "../support/api";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  activityLines,
  answerOfRun,
  call,
  clientActivity,
  draftCount,
  draftRow,
  fullClientBody,
  generic,
  makeDraft,
  nameless,
  nextName,
  NO_SUCH_ID,
  NOTE,
  refusedWrites,
  stampless,
  sweepClients,
  WRITERS,
  type Body,
} from "./client-helpers";

const POST_DIR = "api-clients-draft-create";
const PUT_DIR = "api-clients-draft-update";
const DEL_DIR = "api-clients-draft-delete";
beforeAll(() => sweepClients());
afterAll(() => sweepClients());

const post = (who: Parameters<typeof call>[0], body?: unknown) =>
  call(who, "/api/clients/draft", { method: "POST", body });
const put = (who: Parameters<typeof call>[0], id: string, body: unknown) =>
  call(who, `/api/clients/draft/${id}`, { method: "PUT", body });
const del = (who: Parameters<typeof call>[0], id: string) =>
  call(who, `/api/clients/draft/${id}`, { method: "DELETE" });
const logged = async () => {
  await new Promise((r) => setTimeout(r, 800));
  return activityLines(await clientActivity());
};
/** The answer of a write and the draft the table holds after it (ids, makers and stamps replaced). */
async function after(r: Awaited<ReturnType<typeof post>>) {
  const id = r.json?.draft?.id;
  return {
    status: r.status,
    answer: stampless(
      r.json?.draft
        ? { ...r.json, draft: nameless(generic(r.json.draft)) }
        : r.json
    ),
    row: id ? nameless(generic(await draftRow(id))) : null,
  };
}

describe("POST /api/clients/draft", () => {
  it("the four roles of the screen (and the super admin) make a draft: 201, the same stored row, the maker is the caller; the other staff accounts, a jobseeker, no token and a bad token are refused", async () => {
    const out: Record<string, unknown> = {};
    for (const role of WRITERS) {
      const r = await post(role, {
        companyName: nextName("role"),
        notes: NOTE,
        shortCode: "dr",
        city1: "Toronto",
      });
      expect(r.status, `${role}: ${r.text}`).toBe(201);
      const row = await draftRow(r.json.draft.id);
      expect(row.created_by_user_id, role).toBe(STAFF[role].id);
      expect(row.updated_by_user_id, role).toBe(STAFF[role].id);
      out[role] = await after(r);
    }
    for (const role of WRITERS) expect(out[role], role).toEqual(out.admin);
    const before = await draftCount();
    const refused = await refusedWrites(
      (who) => post(who, { companyName: nextName("refused") }),
      async () => (await draftCount()) === before
    );
    await pin(POST_DIR, 1, "made by each staff role", {
      roles: [...WRITERS],
      ...(out.admin as object),
      refused,
      ...(await noTokenAnswers("/api/clients/draft", {
        method: "POST",
        body: { companyName: nextName("anon") },
      })),
    });
    expect(await draftCount()).toBe(before);
  });

  it("every field of the form is stored under its own column; a body with nothing in it is a draft with nothing in it", async () => {
    const full = await post("admin", fullClientBody(nextName("full")));
    expect(full.status, full.text).toBe(201);
    const empty = await post("admin", {});
    expect(empty.status, empty.text).toBe(201);
    const none = await post("admin");
    await pin(POST_DIR, 2, "a draft with every field, and an empty one", {
      full: await after(full),
      "an empty body": await after(empty),
      "no body at all": await after(none),
    });
  });

  it("the short code is cut to five capitals and never refused; the keys it takes for itself; keys that are not columns are a 500", async () => {
    const out: Record<string, unknown> = {};
    const cases: Array<[string, Body]> = [
      ["short code: one letter", { shortCode: "a" }],
      ["short code: six letters", { shortCode: "abcdefgh" }],
      ["short code: spaces around two letters", { shortCode: "  ab  " }],
      ["short code: empty", { shortCode: "" }],
      ["short code: null", { shortCode: null }],
      [
        "the keys the server sets itself",
        {
          id: "00000000-0000-4000-8000-0000000000ff",
          isDraft: false,
          createdByUserId: "00000000-0000-4000-8000-0000000000fe",
          createdAt: "2001-01-01T00:00:00Z",
          lastUpdated: "2001-01-01T00:00:00Z",
        },
      ],
      ["a key that is not a column", { somethingElse: 1 }],
      ["a copy flag as a word", { invoiceCC2: "maybe" }],
      ["a wsib code in lower case", { wsibCode: "a1" }],
      ["a wsib code left empty", { wsibCode: "" }],
      [
        "a company name of 256 letters",
        { companyName: `R6 ${"x".repeat(253)}` },
      ],
      ["a province of three letters", { province1: "ONT" }],
    ];
    for (const [label, over] of cases)
      out[label] = await after(
        await post("admin", {
          companyName: nextName("edge"),
          notes: NOTE,
          ...over,
        })
      );
    await pin(
      POST_DIR,
      3,
      "what is cut, what is taken and what is refused",
      out
    );
  });

  it("the activity line it logs, if its action type exists in the table", async () => {
    await sweepClients();
    expect(
      (
        await post("recruiter_manager", {
          companyName: nextName("log"),
          shortCode: "lg",
        })
      ).status
    ).toBe(201);
    await pin(
      POST_DIR,
      4,
      "the activity lines of a draft create",
      (await logged()).filter((l) => l.action_type === "create_client_draft")
    );
  });
});

describe("PUT /api/clients/draft/:id", () => {
  it("the four roles of the screen (and the super admin) change a draft someone else made: 200, the changer is the caller, the maker stays; the other staff accounts and a jobseeker are refused", async () => {
    const out: Record<string, unknown> = {};
    for (const role of WRITERS) {
      const made = await makeDraft(
        role === "admin" ? "recruiter_manager" : "admin",
        "role"
      );
      const r = await put(role, made.id, {
        companyName: made.companyName,
        city1: "Ottawa",
        notes: NOTE,
      });
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const row = await draftRow(made.id);
      expect(row.updated_by_user_id, role).toBe(STAFF[role].id);
      expect(row.created_by_user_id, role).not.toBe(STAFF[role].id);
      out[role] = await after(r);
    }
    for (const role of WRITERS) expect(out[role], role).toEqual(out.admin);
    const target = await makeDraft("admin", "js");
    const refused = await refusedWrites(
      (who) => put(who, target.id, { city1: "Hacked" }),
      async () => (await draftRow(target.id)).city1 === null
    );
    await pin(PUT_DIR, 1, "changed by each staff role", {
      roles: [...WRITERS],
      ...(out.admin as object),
      refused,
      ...(await noTokenAnswers(`/api/clients/draft/${target.id}`, {
        method: "PUT",
        body: { city1: "x" },
      })),
    });
  });

  it("only the keys of the body change; null clears a column; the short code is cut; a key that is not a column is a 500; a creator in the body is ignored (the draft stays its maker's)", async () => {
    const out: Record<string, unknown> = {};
    const made = await makeDraft(
      "admin",
      "keys",
      fullClientBody(nextName("keys"))
    );
    const rowOf = async () => nameless(generic(await draftRow(made.id)));
    const before = await rowOf();
    const send = async (label: string, body: Body) => {
      const r = await put("admin", made.id, body);
      out[label] = {
        status: r.status,
        answer: answerOfRun(r).answer.error ?? "ok",
        row: await rowOf(),
      };
    };
    await send("one key", { city1: "Halifax" });
    await send("null clears", { website: null, listName: null });
    await send("an empty body", {});
    await send("short code in lower case, too long", {
      shortCode: " abcdefgh ",
    });
    await send("a key that is not a column", { somethingElse: 1 });
    await send("a copy flag as a word", { invoiceCC2: "maybe" });
    await send("a province of three letters", { province1: "ONT" });
    await send("another maker", { createdByUserId: STAFF.sales.id });
    await send("another maker, as the column", {
      created_by_user_id: STAFF.sales.id,
    });
    expect((await draftRow(made.id)).created_by_user_id).toBe(STAFF.admin.id);
    await pin(PUT_DIR, 2, "what the keys of the body do", { before, ...out });
  });

  it("an id nobody has is a 404, something that is not an id a 500; with no id the route is PUT /:id and says there is no such client", async () => {
    const body = { companyName: nextName("x") };
    await pin(PUT_DIR, 3, "no such draft", {
      "an id nobody has": answerOfRun(await put("admin", NO_SUCH_ID, body)),
      "not an id": answerOfRun(await put("admin", "not-an-id", body)),
      "no id": answerOfRun(
        await call("admin", "/api/clients/draft", { method: "PUT", body })
      ),
      "no id, a slash after": answerOfRun(
        await call("admin", "/api/clients/draft/", { method: "PUT", body })
      ),
    });
    expect(await draftCount()).toBeGreaterThanOrEqual(0);
  });

  it("the activity line it logs, if its action type exists in the table", async () => {
    await sweepClients();
    const again = await makeDraft("admin", "log");
    expect(
      (
        await put("accountant_manager", again.id, {
          companyName: again.companyName,
          city1: "x",
        })
      ).status
    ).toBe(200);
    await pin(
      PUT_DIR,
      4,
      "the activity lines of a draft update",
      (await logged()).filter((l) => l.action_type === "update_client_draft")
    );
  });
});

describe("DELETE /api/clients/draft/:id", () => {
  it("every writer deletes their own draft and another person's (drafts are shared, inbox 94; until R-6b another person's was a 403); the staff accounts without the role and a jobseeker are refused and the draft stays", async () => {
    const out: Record<string, unknown> = {};
    for (const role of WRITERS) {
      const mine = await makeDraft(role, "mine");
      const before = await draftCount();
      const r = await del(role, mine.id);
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      expect(await draftRow(mine.id), role).toBeNull();
      expect(await draftCount()).toBe(before - 1);
      const theirs = await makeDraft(
        role === "admin" ? "recruiter_manager" : "admin",
        "theirs"
      );
      const others = await del(role, theirs.id);
      expect(others.status, role).toBe(200);
      expect(await draftRow(theirs.id), role).toBeNull();
      out[role] = {
        own: { ...answerOfRun(r), answer: { ...r.json, deletedId: "<id>" } },
        another: {
          ...answerOfRun(others),
          answer: { ...others.json, deletedId: "<id>" },
        },
      };
    }
    for (const role of WRITERS) expect(out[role], role).toEqual(out.admin);
    const target = await makeDraft("admin", "js");
    const refusedByRole = await refusedWrites(
      (who) => del(who, target.id),
      async () => (await draftRow(target.id)) !== null
    );
    await pin(DEL_DIR, 1, "deleted by who", {
      roles: [...WRITERS],
      ...(out.admin as object),
      refused: refusedByRole,
      ...(await noTokenAnswers(`/api/clients/draft/${target.id}`, {
        method: "DELETE",
      })),
    });
    expect(await draftRow(target.id)).not.toBeNull();
  });

  it("a draft nobody has and one already deleted are a 404; something that is not an id is a 500", async () => {
    const made = await makeDraft("admin", "gone");
    expect((await del("admin", made.id)).status).toBe(200);
    await pin(DEL_DIR, 2, "nothing to delete", {
      "the same draft again": answerOfRun(await del("admin", made.id)),
      "an id nobody has": answerOfRun(await del("admin", NO_SUCH_ID)),
      "not an id": answerOfRun(await del("admin", "not-an-id")),
    });
  });

  it("the activity line it logs, if its action type exists in the table", async () => {
    await sweepClients();
    const again = await makeDraft("recruiter_manager", "dlog");
    expect((await del("recruiter_manager", again.id)).status).toBe(200);
    await pin(
      DEL_DIR,
      3,
      "the activity lines of a draft delete",
      (await logged()).filter((l) => l.action_type === "delete_client_draft")
    );
  });
});
