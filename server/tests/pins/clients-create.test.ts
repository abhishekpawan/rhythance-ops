// API pins for POST /api/clients (R-6, recorded on the code as it is, before the split).
//
// `authorizeExactRoles` with the four roles the Create Client screen is offered to (admin, recruiter_manager,
// accountant_manager, recruiter_director; the super admin is an admin): those five accounts create a client, the
// recruiter, the bookkeeper, sales and a jobseeker are refused with a 403 (since DEV-8, inbox 93). The server checks nine fields are not empty,
// that the company name is new, and that a short code has 2 to 5 letters; everything else the table refuses comes
// back as a bare 500. The writes it makes are pinned as stored rows (service key), with the activity line it logs.
//
// Writes only on clients this file makes (name "R6 ..."), removed in `beforeAll` and `afterAll`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAFF } from "../support/api";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  activityLines,
  answerOfRun,
  call,
  clientActivity,
  clientBody,
  clientCount,
  clientRow,
  fullClientBody,
  generic,
  nameless,
  nextName,
  NOTE,
  refusedWrites,
  sweepClients,
  WRITERS,
  type Body,
} from "./client-helpers";

const DIR = "api-clients-create";
beforeAll(() => sweepClients());
afterAll(() => sweepClients());

const post = (who: Parameters<typeof call>[0], body: unknown) =>
  call(who, "/api/clients", { method: "POST", body });
/** The activity rows, after the server has had time to write them. */
const logged = async () => {
  await new Promise((r) => setTimeout(r, 800));
  return activityLines(await clientActivity());
};
/** What a create gave back and what the table holds now. */
async function made(r: Awaited<ReturnType<typeof post>>) {
  return {
    status: r.status,
    answer: generic(r.json?.client ?? r.json),
    row: r.json?.client ? generic(await clientRow(r.json.client.id)) : null,
  };
}

describe("POST /api/clients, who may", () => {
  it("the four roles of the screen (and the super admin) create a client: 201, the same stored row, the maker is the caller; the other staff accounts, a jobseeker, no token and a bad token are refused", async () => {
    const out: Record<string, unknown> = {};
    for (const role of WRITERS) {
      const name = nextName("role");
      const r = await post(role, clientBody(name));
      expect(r.status, `${role}: ${r.text}`).toBe(201);
      const row = await clientRow(r.json.client.id);
      expect(row.created_by_user_id, role).toBe(STAFF[role].id);
      expect(row.updated_by_user_id, role).toBe(STAFF[role].id);
      expect(r.json.client.createdByUserId, role).toBe(STAFF[role].id);
      out[role] = {
        status: r.status,
        message: r.json.message,
        answer: nameless(generic(r.json.client)),
        row: nameless(generic(row)),
      };
    }
    for (const role of WRITERS) expect(out[role], role).toEqual(out.admin);
    const before = await clientCount();
    const refused = await refusedWrites(
      (who) => post(who, clientBody(nextName("refused"))),
      async () => (await clientCount()) === before
    );
    await pin(DIR, 1, "created by each staff role", {
      roles: [...WRITERS],
      ...(out.admin as object),
      refused,
      ...(await noTokenAnswers("/api/clients", {
        method: "POST",
        body: clientBody(nextName("anon")),
      })),
    });
    expect(await clientCount()).toBe(before);
  });

  it("every field of the form, with all three contacts and their copy flags, is stored under its own column", async () => {
    const name = nextName("full");
    const r = await post("admin", fullClientBody(name));
    expect(r.status, r.text).toBe(201);
    const row = await clientRow(r.json.client.id);
    expect(row.created_by_user_id).toBe(STAFF.admin.id);
    await pin(DIR, 2, "a client with every field", {
      answer: nameless(generic(r.json.client)),
      row: nameless(generic(row)),
    });
  });

  it("the activity line it logs: who, what and the three values it keeps", async () => {
    await sweepClients();
    const name = nextName("log");
    const r = await post(
      "recruiter_manager",
      clientBody(name, {
        shortCode: "lg",
        clientManager: "Test Manager",
        website: "https://example.test/log",
      })
    );
    expect(r.status, r.text).toBe(201);
    const lines = await logged();
    expect(lines.length).toBe(1);
    await pin(DIR, 3, "the activity line of a create", lines);
  });
});

describe("POST /api/clients, what the server refuses", () => {
  const REQUIRED = [
    "companyName",
    "billingName",
    "contactPersonName1",
    "emailAddress1",
    "mobile1",
    "streetAddress1",
    "city1",
    "province1",
    "postalCode1",
  ];

  it("each of the nine required fields missing, empty or null is a 400 that names it; nothing is stored", async () => {
    const before = await clientCount();
    const out: Record<string, unknown> = {};
    for (const field of REQUIRED) {
      const { [field]: _gone, ...rest } = clientBody(nextName("req"));
      out[`${field} missing`] = answerOfRun(await post("admin", rest));
      out[`${field} empty`] = answerOfRun(
        await post("admin", clientBody(nextName("req"), { [field]: "" }))
      );
      out[`${field} null`] = answerOfRun(
        await post("admin", clientBody(nextName("req"), { [field]: null }))
      );
    }
    out["only spaces count as filled in"] = await made(
      await post("admin", clientBody(nextName("req"), { billingName: "   " }))
    );
    for (const [k, v] of Object.entries(out))
      if (!k.startsWith("only")) expect((v as any).status, k).toBe(400);
    out["several missing: the first in the server's order is named"] =
      answerOfRun(
        await post("admin", { notes: NOTE, billingName: "x", city1: "y" })
      );
    expect(await clientCount()).toBe(before + 1); // only the one that was spaces
    await pin(DIR, 4, "required fields", out);
  });

  it("a company name that is taken is a 409 (exact text, any other spelling is a new client); a short code needs 2 to 5 letters and is stored in capitals", async () => {
    const name = nextName("dup");
    await post("admin", clientBody(name));
    const out: Record<string, unknown> = {
      "the same name": answerOfRun(await post("admin", clientBody(name))),
      "the name of a seeded client": answerOfRun(
        await post("admin", clientBody("Northwind Test Staffing Client"))
      ),
      "the same name in capitals": await made(
        await post("admin", clientBody(name.toUpperCase()))
      ),
      "the same name and a space": await made(
        await post("admin", clientBody(`${name} `))
      ),
    };
    expect((out["the same name"] as any).status).toBe(409);
    const codes: Array<[string, unknown]> = [
      ["one letter", "a"],
      ["six letters", "abcdef"],
      ["two letters", "ab"],
      ["five letters", "abcde"],
      ["spaces around two letters", "  ab  "],
      ["only spaces", "   "],
      ["empty", ""],
      ["null", null],
      ["six with spaces around five", " abcde "],
      ["a number", 12345],
    ];
    for (const [label, shortCode] of codes)
      out[`short code: ${label}`] = await made(
        await post("admin", clientBody(nextName("code"), { shortCode }))
      );
    out["short code: left out"] = await made(
      await post("admin", clientBody(nextName("code")))
    );
    await pin(DIR, 5, "name and short code", out);
  });

  it("what the table refuses is a bare 500 ('Failed to create client'), and the server never looks at the rest", async () => {
    const before = await clientCount();
    const ok = (over: Body) => clientBody(nextName("bad"), over);
    const dropped = (field: string) => {
      const { [field]: _gone, ...rest } = ok({});
      return rest;
    };
    const out: Record<string, unknown> = {};
    for (const field of [
      "currency",
      "invoiceLanguage",
      "workProvince",
      "preferredPaymentMethod",
      "terms",
      "payCycle",
      "creditLimit",
    ])
      out[`${field} left out`] = answerOfRun(
        await post("admin", dropped(field))
      );
    const refused: Array<[string, Body]> = [
      ["a currency of four letters", { currency: "CADD" }],
      ["a province of three letters", { province1: "ONT" }],
      ["a work province of three letters", { workProvince: "ONT" }],
      ["a postal code of eleven characters", { postalCode1: "M5V 0A9 0000" }],
      [
        "a company name of 256 letters",
        { companyName: `R6 ${"x".repeat(253)}` },
      ],
      ["a WSIB code in lower case", { wsibCode: "a1" }],
      ["a WSIB code of three characters", { wsibCode: "A12" }],
      ["a merge flag that is not a flag", { mergeInvoice: "maybe" }],
      [
        "an invoice language of eleven letters",
        { invoiceLanguage: "Portuguesexx" },
      ],
    ];
    for (const [label, over] of refused)
      out[label] = answerOfRun(await post("admin", ok(over)));
    for (const v of Object.values(out)) expect((v as any).status).toBe(500);
    expect(await clientCount()).toBe(before);
    const accepted: Array<[string, Body]> = [
      ["a currency the screen never offers", { currency: "EUR" }],
      ["an email that is not an email", { emailAddress1: "not an email" }],
      ["a phone number of letters", { mobile1: "call me" }],
      ["a website that is not a website", { website: "not a url" }],
      ["a province that is not one", { province1: "ZZ" }],
      ["terms the screen never offers", { terms: "Net 999" }],
      ["a credit limit of words", { creditLimit: "lots" }],
      ["a valid WSIB code", { wsibCode: "B7" }],
      ["an empty WSIB code", { wsibCode: "" }],
      ["a copy flag as a word", { invoiceCC2: "yes" }],
      [
        "fields it does not know, and ones it must not take",
        {
          id: "00000000-0000-4000-8000-0000000000ff",
          createdByUserId: "00000000-0000-4000-8000-0000000000fe",
          isDraft: true,
          createdAt: "2001-01-01T00:00:00Z",
          somethingElse: 1,
        },
      ],
    ];
    for (const [label, over] of accepted)
      out[`stored anyway: ${label}`] = await made(
        await post("admin", ok(over))
      );
    await pin(DIR, 6, "what the table refuses and what nobody checks", out);
  });
});
