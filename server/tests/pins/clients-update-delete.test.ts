// API pins for PUT /api/clients/:id and DELETE /api/clients/:id (R-6, recorded on the code as it is, before the split).
//
// PUT is `authorizeExactRoles` with the four roles the Edit Client screen is offered to (admin, recruiter_manager,
// accountant_manager, recruiter_director; the super admin is an admin): those five accounts change a client, the
// recruiter, the bookkeeper, sales and a jobseeker get 403 (since DEV-8, inbox 93). It checks the client exists, then the same nine fields and
// short code as the create, and replaces every column the body names (a key the body leaves out is not written).
// DELETE is `authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"])`: the other five staff accounts
// get 403. The table refuses a client an invoice or a position points at.
//
// Writes only on clients this file makes (name "R6 ..."), removed in `beforeAll` and `afterAll`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAFF } from "../support/api";
import { noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import { makeInvoice, sweepInvoices } from "./invoice-helpers";
import {
  activityLines,
  answerOfRun,
  call,
  CLIENT,
  clientActivity,
  clientBody,
  clientCount,
  clientRow,
  fullClientBody,
  generic,
  makeClient,
  nameless,
  nextName,
  NO_SUCH_ID,
  refusedWrites,
  sweepClients,
  WRITERS,
  type Body,
} from "./client-helpers";

const PUT_DIR = "api-clients-update";
const DEL_DIR = "api-clients-delete";
const sweep = async () => {
  await sweepInvoices();
  await sweepClients();
};
beforeAll(sweep);
afterAll(sweep);

const put = (who: Parameters<typeof call>[0], id: string, body: unknown) =>
  call(who, `/api/clients/${id}`, { method: "PUT", body });
const del = (who: Parameters<typeof call>[0], id: string) =>
  call(who, `/api/clients/${id}`, { method: "DELETE" });
const logged = async () => {
  await new Promise((r) => setTimeout(r, 800));
  return activityLines(await clientActivity());
};
/** The answer of a write and the row the table holds after it. */
async function after(r: Awaited<ReturnType<typeof put>>, id: string) {
  return {
    status: r.status,
    answer: generic(r.json?.client ?? r.json),
    row: generic(await clientRow(id)),
  };
}

describe("PUT /api/clients/:id", () => {
  it("the four roles of the screen (and the super admin) change a client they did not make: 200, the same stored row, the editor is the caller, the maker stays; the other staff accounts and a jobseeker are refused", async () => {
    const out: Record<string, unknown> = {};
    for (const role of WRITERS) {
      const made = await makeClient(
        role === "admin" ? "recruiter_manager" : "admin",
        "role"
      );
      const r = await put(
        role,
        made.id,
        clientBody(made.companyName, {
          city1: "Ottawa",
          notes: "R6-PIN edited",
        })
      );
      expect(r.status, `${role}: ${r.text}`).toBe(200);
      const row = await clientRow(made.id);
      expect(row.updated_by_user_id, role).toBe(STAFF[role].id);
      expect(row.created_by_user_id, role).not.toBe(STAFF[role].id);
      expect(row.city1).toBe("Ottawa");
      out[role] = {
        status: r.status,
        message: r.json.message,
        answer: nameless(generic(r.json.client)),
        row: nameless(generic(row)),
      };
    }
    for (const role of WRITERS) expect(out[role], role).toEqual(out.admin);
    const target = await makeClient("admin", "js");
    const refused = await refusedWrites(
      (who) =>
        put(
          who,
          target.id,
          clientBody(target.companyName, { city1: "Hacked" })
        ),
      async () => (await clientRow(target.id)).city1 === "Toronto"
    );
    await pin(PUT_DIR, 1, "changed by each staff role", {
      roles: [...WRITERS],
      ...(out.admin as object),
      refused,
      ...(await noTokenAnswers(`/api/clients/${target.id}`, {
        method: "PUT",
        body: clientBody(target.companyName),
      })),
    });
  });

  it("the body replaces every column: a client filled in everywhere, saved with only the required fields", async () => {
    const full = await makeClient(
      "admin",
      "full",
      fullClientBody(nextName("full"))
    );
    const before = await clientRow(full.id);
    const r = await put(
      "admin",
      full.id,
      clientBody(full.companyName, { shortCode: "kept" })
    );
    expect(r.status, r.text).toBe(200);
    await pin(PUT_DIR, 2, "a full client saved with the required fields only", {
      before: nameless(generic(before)),
      after: nameless((await after(r, full.id)).row),
    });
  });

  it("every field of the form, changed: the stored row, the copy flags and the capitals of the short code", async () => {
    const made = await makeClient("admin", "all");
    const r = await put(
      "recruiter_director",
      made.id,
      fullClientBody(made.companyName, {
        shortCode: " zz ",
        invoiceCC3: true,
        mergeInvoice: false,
      })
    );
    expect(r.status, r.text).toBe(200);
    const got = await after(r, made.id);
    expect(got.row.short_code).toBe("ZZ");
    await pin(PUT_DIR, 3, "every field changed", {
      answer: nameless(got.answer),
      row: nameless(got.row),
    });
  });

  it("what the server refuses: no such client first, then the nine fields, a taken name (the client's own name is fine), the short code", async () => {
    const a = await makeClient("admin", "a");
    const b = await makeClient("admin", "b", { shortCode: "BB" });
    const out: Record<string, unknown> = {
      "an id nobody has": answerOfRun(
        await put("admin", NO_SUCH_ID, clientBody(nextName("x")))
      ),
      "not an id": answerOfRun(
        await put("admin", "not-an-id", clientBody(nextName("x")))
      ),
      "an id nobody has, with an empty body": answerOfRun(
        await put("admin", NO_SUCH_ID, {})
      ),
      "the draft route with no id (PUT /api/clients/draft)": answerOfRun(
        await put("admin", "draft", clientBody(nextName("x")))
      ),
      "an empty body": answerOfRun(await put("admin", a.id, {})),
    };
    for (const field of [
      "companyName",
      "billingName",
      "contactPersonName1",
      "emailAddress1",
      "mobile1",
      "streetAddress1",
      "city1",
      "province1",
      "postalCode1",
    ]) {
      out[`${field} empty`] = answerOfRun(
        await put("admin", a.id, clientBody(a.companyName, { [field]: "" }))
      );
    }
    out["the name of another client"] = answerOfRun(
      await put("admin", a.id, clientBody(b.companyName))
    );
    out["the name of a seeded client"] = answerOfRun(
      await put("admin", a.id, clientBody("Northwind Test Staffing Client"))
    );
    out["its own name"] = await after(
      await put("admin", a.id, clientBody(a.companyName, { city1: "Same" })),
      a.id
    );
    for (const [label, shortCode] of [
      ["one letter", "x"],
      ["six letters", "abcdef"],
      ["only spaces", "   "],
      ["empty", ""],
      ["null", null],
    ] as Array<[string, unknown]>)
      out[`short code: ${label}`] = await after(
        await put("admin", a.id, clientBody(a.companyName, { shortCode })),
        a.id
      );
    for (const [label, over] of [
      ["a currency of four letters", { currency: "CADD" }],
      ["a WSIB code in lower case", { wsibCode: "a1" }],
      ["a province of three letters", { province1: "ONT" }],
      ["a copy flag that is not a flag", { invoiceCC2: "maybe" }],
      ["an invoice language left out", { invoiceLanguage: undefined }],
      ["a currency left out", { currency: undefined }],
    ] as Array<[string, Body]>)
      out[label] = await after(
        await put("admin", a.id, clientBody(a.companyName, over)),
        a.id
      );
    await pin(PUT_DIR, 4, "what the server refuses", out);
  });

  it("the activity line it logs: the fields the body named, even on a refused change", async () => {
    await sweepClients();
    const again = await makeClient("admin", "log");
    const r = await put(
      "accountant_manager",
      again.id,
      clientBody(again.companyName, {
        shortCode: "ab",
        website: "https://x.test",
      })
    );
    expect(r.status, r.text).toBe(200);
    const bad = await put(
      "accountant_manager",
      again.id,
      clientBody(again.companyName, { city1: "" })
    );
    expect(bad.status).toBe(400);
    const lines = (await logged()).filter(
      (l) => l.action_type === "update_client"
    );
    await pin(
      PUT_DIR,
      5,
      "the activity lines of an update and a refused one",
      lines
    );
  });
});

describe("DELETE /api/clients/:id", () => {
  it("the admin, the super admin, the recruiter manager and the recruiter director delete a client; the other four staff accounts are refused (403) and nothing is deleted", async () => {
    const allowed = STAFF_ROLES.filter((r) =>
      [
        "admin",
        "superadmin",
        "recruiter_manager",
        "recruiter_director",
      ].includes(r)
    );
    const out: Record<string, unknown> = {};
    for (const role of STAFF_ROLES) {
      const made = await makeClient("admin", "del");
      const before = await clientCount();
      const r = await del(role, made.id);
      if (allowed.includes(role)) {
        expect(r.status, `${role}: ${r.text}`).toBe(200);
        expect(await clientRow(made.id), role).toBeNull();
        expect(await clientCount()).toBe(before - 1);
        out[role] = {
          ...answerOfRun(r),
          answer: { ...r.json, deletedId: "<id>" },
        };
      } else {
        expect(r.status, `${role}: ${r.text}`).toBe(403);
        expect(await clientRow(made.id), role).not.toBeNull();
        expect(await clientCount()).toBe(before);
        out[role] = answerOfRun(r);
      }
    }
    const target = await makeClient("admin", "del");
    const jobseeker = await del("jobseeker", target.id);
    expect(jobseeker.status).toBe(403);
    await pin(DEL_DIR, 1, "deleted by who", {
      ...out,
      jobseeker: answerOfRun(jobseeker),
      ...(await noTokenAnswers(`/api/clients/${target.id}`, {
        method: "DELETE",
      })),
    });
    expect(await clientRow(target.id)).not.toBeNull();
    for (const id of Object.values(CLIENT))
      expect(await clientRow(id), "a seeded client").not.toBeNull();
  });

  it("a client nobody has, one already deleted, and something that is not an id are all a 404", async () => {
    const made = await makeClient("admin", "gone");
    expect((await del("admin", made.id)).status).toBe(200);
    await pin(DEL_DIR, 2, "nothing to delete", {
      "the same client again": answerOfRun(await del("admin", made.id)),
      "an id nobody has": answerOfRun(await del("admin", NO_SUCH_ID)),
      "not an id": answerOfRun(await del("admin", "not-an-id")),
      "the word draft": answerOfRun(await del("admin", "draft")),
    });
  });

  it("a client with an invoice is refused by the table: a bare 500, the client and the invoice stay", async () => {
    const made = await makeClient("admin", "inv");
    const invoice = await makeInvoice("admin", "C", { clientId: made.id });
    const r = await del("admin", made.id);
    expect(r.status).toBe(500);
    expect(await clientRow(made.id)).not.toBeNull();
    await pin(DEL_DIR, 3, "a client an invoice points at", answerOfRun(r));
    await sweepInvoices();
    // with the invoice gone, the same delete works
    expect((await del("admin", made.id)).status).toBe(200);
    expect(invoice.id).toBeTruthy();
  });

  it("the activity line it logs: the name, and three values it keeps of the deleted client", async () => {
    await sweepClients();
    const made = await makeClient("admin", "dlog", {
      shortCode: "dl",
      clientManager: "Test Manager",
    });
    expect((await del("recruiter_manager", made.id)).status).toBe(200);
    const lines = (await logged()).filter(
      (l) => l.action_type === "delete_client"
    );
    await pin(DEL_DIR, 4, "the activity line of a delete", lines);
  });
});
