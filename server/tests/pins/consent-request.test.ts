// API pins for the two consent writes that send e-mail (R-7, recorded on the code as it is, before the split):
//   POST /api/consent/request   make a document and one record (with its own signing token) per recipient; e-mail each one
//   POST /api/consent/resend    send the signing link again for chosen records, and move their "sent" date
//
// Who may call them, from the route file: the request is `requireSuperAdmin` (the account whose roles hold "superadmin";
// the admin is refused with "Only super admins can create consent requests", as are the six recruiter-type accounts and a
// jobseeker); the resend is `authorizeRoles(["admin", "recruiter"])`, so all eight staff accounts. The screens offer the
// request to four roles (docs/role-access-control.md lists the mismatch).
//
// Every message is recorded by the outbound stand-in, never sent. The pins assert who it goes to, its subject and that
// html and text were built, never the body (the link inside holds the secret token). The e-mail goes out after the
// answer has gone, so each test waits for it; a request that fails sends none.
//
// Writes only on documents named "R7 ..." and records of the pins' own documents; the seeded records are never
// resent (a resend moves `sent_at`). Everything is removed in beforeAll and afterAll.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { noTokenAnswers, pin } from "./module-helpers";
import {
  activityLines,
  ADMIN_TYPE,
  answered,
  call,
  CONSENT,
  CONSENT_PEOPLE,
  consentActivity,
  documentRow,
  emailsSent,
  expectSeedUnchanged,
  FIELDS,
  generic,
  insertDocument,
  insertRecord,
  mailOf,
  newEmails,
  nextName,
  NO_SUCH_ID,
  RECRUITER_TYPE,
  recordRow,
  rest,
  rows,
  seedState,
  sweepConsent,
  type Body,
} from "./consent-helpers";

const REQUEST = "api-consent-request";
const RESEND = "api-consent-resend";

let seeded: Awaited<ReturnType<typeof seedState>>;
beforeAll(async () => {
  await sweepConsent();
  seeded = await seedState();
});
afterAll(async () => {
  await sweepConsent();
  await expectSeedUnchanged(seeded);
});

const P = CONSENT_PEOPLE;
const requestBody = (name: string, over: Body = {}): Body => ({
  fileName: name,
  filePath: "originals/test-consent.pdf",
  recipientIds: [P.sin, P.cash],
  recipientType: "jobseeker_profile",
  ...over,
});
const send = (who: string, body: unknown) =>
  call(who as any, "/api/consent/request", { method: "POST", body });
/** Documents there are besides the four of the seed (a request made from a template takes the template's file name). */
const r7Documents = async () =>
  (await rows("consent_documents", "select=id")).length - 4;

/** The e-mails a call made, with what the pins assert of each (sorted: the order of sending is not fixed by the code). */
async function mailsAfter(before: number, n: number) {
  const sent = await newEmails(before, n);
  return sent
    .map((m) => ({ ...mailOf(m), from: m.from, cc: m.cc, bcc: m.bcc }))
    .sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
}

describe("POST /api/consent/request", () => {
  it("only the super admin makes a request: 201, the document, one record per person with its own 64-character token, one e-mail each; the admin, the six recruiter-type accounts and a jobseeker are refused and nothing is made or sent", async () => {
    await sweepConsent();
    const before = emailsSent().length;
    const name = "R7 who request";
    const r = await send("superadmin", requestBody(name));
    expect(r.status, r.text).toBe(201);
    const mails = await mailsAfter(before, 2);
    const doc = await documentRow(r.json.document.id);
    const recs = await rows(
      "consent_records",
      `document_id=eq.${doc.id}&order=consentable_id&select=*`
    );
    expect(recs).toHaveLength(2);
    for (const rec of recs) expect(rec.consent_token).toMatch(/^[0-9a-f]{64}$/);
    expect(new Set(recs.map((x) => x.consent_token)).size).toBe(2);
    const refused: Record<string, unknown> = {};
    const mailsBefore = emailsSent().length;
    for (const who of [
      ...ADMIN_TYPE.filter((w) => w !== "superadmin"),
      ...RECRUITER_TYPE,
      "jobseeker",
    ] as const) {
      const x = await send(who, requestBody(nextName("refused")));
      expect(x.status, who).toBe(403);
      refused[who] = answered(x);
    }
    expect(await r7Documents()).toBe(1);
    expect(await newEmails(mailsBefore, 0)).toEqual([]);
    await pin(REQUEST, 1, "who may make a request", {
      answer: answered(r),
      document: generic({ ...doc, id: "<id>", uploaded_by: "<who>" }),
      uploadedBy: doc.uploaded_by === "00000000-0000-4000-8000-000000000002",
      records: recs.map((rec) =>
        generic({
          ...rec,
          id: "<id>",
          document_id: "<id>",
          consent_token: "<token of 64 hex characters>",
        })
      ),
      emails: mails,
      refused,
      ...(await noTokenAnswers("/api/consent/request", {
        method: "POST",
        body: requestBody("x"),
      })),
    });
  });

  it("a request for clients: one record and one e-mail per client, to the client's first address", async () => {
    await sweepConsent();
    const before = emailsSent().length;
    const r = await send(
      "superadmin",
      requestBody("R7 clients request", {
        recipientIds: [P.northwind, P.pacific],
        recipientType: "client",
      })
    );
    expect(r.status, r.text).toBe(201);
    const mails = await mailsAfter(before, 2);
    const recs = await rows(
      "consent_records",
      `document_id=eq.${r.json.document.id}&order=consentable_id&select=consentable_id,consentable_type,status`
    );
    await pin(REQUEST, 2, "a request for clients", {
      answer: answered(r),
      records: recs,
      emails: mails,
    });
  });

  it("a person with no address, or who is not there, gets a record and no e-mail; the same person twice, or an id that is not an id, fails the whole request and leaves nothing behind", async () => {
    await sweepConsent();
    const out: Record<string, unknown> = {};
    let before = emailsSent().length;
    const gone = await send(
      "superadmin",
      requestBody("R7 gone person", { recipientIds: [P.sin, NO_SUCH_ID] })
    );
    expect(gone.status, gone.text).toBe(201);
    out["one person who is not there"] = {
      answer: answered(gone),
      emails: await mailsAfter(before, 1),
      records: gone.json.recordCount,
    };
    const docsBefore = await r7Documents();
    for (const [name, ids] of [
      ["the same person twice", [P.sin, P.sin]],
      ["an id that is not an id", ["not-an-id"]],
      ["a number", [5]],
      ["an id with a letter too many", [`${P.sin}x`]],
    ] as const) {
      before = emailsSent().length;
      const r = await send(
        "superadmin",
        requestBody(nextName("bad"), { recipientIds: [...ids] })
      );
      out[name] = {
        answer: answered(r),
        emails: await newEmails(before, 0),
        documentsLeftBehind: (await r7Documents()) - docsBefore,
      };
    }
    await pin(REQUEST, 3, "recipients that cannot be used", out);
  });

  it("what the server refuses, one by one (standard mode), and what it accepts that it should not", async () => {
    await sweepConsent();
    const before = emailsSent().length;
    const docsBefore = await r7Documents();
    const cases: Array<[string, Body]> = [
      [
        "no recipients and no type",
        { fileName: "R7 a.pdf", filePath: "p.pdf" },
      ],
      ["no recipient type", requestBody("R7 b", { recipientType: undefined })],
      ["no recipient ids", requestBody("R7 c", { recipientIds: undefined })],
      [
        "recipient ids that are not a list",
        requestBody("R7 d", { recipientIds: P.sin }),
      ],
      ["an empty list", requestBody("R7 e", { recipientIds: [] })],
      [
        "a recipient type nobody offers",
        requestBody("R7 f", { recipientType: "position" }),
      ],
      [
        "the type the onboarding agreement uses (user)",
        requestBody("R7 g", { recipientType: "user" }),
      ],
      ["no file name", requestBody("R7 h", { fileName: undefined })],
      ["no file path", requestBody("R7 i", { filePath: undefined })],
      ["a file name that is not text", requestBody("R7 j", { fileName: 7 })],
      [
        "a consent mode nobody offers",
        requestBody("R7 k", { consentMode: "drawn" }),
      ],
      [
        "the mode written 'Standard'",
        requestBody("R7 l", { consentMode: "Standard" }),
      ],
      ["the mode left empty", requestBody("R7 m", { consentMode: "" })],
      [
        "a template id in standard mode (ignored)",
        requestBody("R7 n", {
          templateId: CONSENT.templates.waiver,
          recipientIds: [P.sin],
        }),
      ],
      [
        "a file that is not a pdf, in standard mode (accepted)",
        requestBody("R7 o.docx", { recipientIds: [P.sin] }),
      ],
      [
        "a path to a file nobody stored (accepted)",
        requestBody("R7 p.pdf", {
          filePath: "nowhere/at-all.pdf",
          recipientIds: [P.sin],
        }),
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, body] of cases) {
      const r = await send("superadmin", body);
      out[name] = answered(r);
    }
    const made = (await r7Documents()) - docsBefore;
    out["documents made by all of these"] = made;
    out["e-mails sent by all of these"] = (await newEmails(before, 3)).length;
    await pin(REQUEST, 4, "standard mode, refused and accepted", out);
  });

  it("auto-fill mode: by template (active, retired, unknown), and with a file and field setup of its own; each refusal", async () => {
    await sweepConsent();
    const docsBefore = await r7Documents();
    const auto = (name: string, over: Body = {}) =>
      requestBody(name, {
        consentMode: "autofill",
        recipientIds: [P.sin],
        ...over,
      });
    const cases: Array<[string, Body]> = [
      [
        "the active template",
        auto("R7 t1", {
          fileName: undefined,
          filePath: undefined,
          templateId: CONSENT.templates.waiver,
        }),
      ],
      [
        "the active template, spaces around its id",
        auto("R7 t2", {
          fileName: undefined,
          filePath: undefined,
          templateId: `  ${CONSENT.templates.waiver}  `,
        }),
      ],
      [
        "the active template and a file name of the caller's (ignored)",
        auto("R7 t3", {
          fileName: "R7 caller.pdf",
          templateId: CONSENT.templates.waiver,
        }),
      ],
      [
        "the retired template",
        auto("R7 t4", { templateId: CONSENT.templates.retired }),
      ],
      ["a template nobody has", auto("R7 t5", { templateId: NO_SUCH_ID })],
      [
        "a template id that is not an id",
        auto("R7 t6", { templateId: "not-an-id" }),
      ],
      ["no template and no field setup", auto("R7 t7")],
      [
        "no template and no file",
        auto("R7 t8", { fileName: undefined, autofillFields: FIELDS }),
      ],
      [
        "no template, a file and a field setup",
        auto("R7 t9.pdf", { autofillFields: FIELDS }),
      ],
      [
        "no template, a file that is not a pdf",
        auto("R7 t10.docx", { autofillFields: FIELDS }),
      ],
      [
        "no template, only a name field",
        auto("R7 t11.pdf", { autofillFields: [FIELDS[0]] }),
      ],
      [
        "no template, a field outside the page",
        auto("R7 t12.pdf", {
          autofillFields: [{ ...FIELDS[0], xPct: 2 }, FIELDS[1]],
        }),
      ],
      [
        "an empty template id (the same as none)",
        auto("R7 t13.pdf", { templateId: "", autofillFields: FIELDS }),
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, body] of cases) {
      const r = await send("superadmin", body);
      const id = r.json?.document?.id as string | undefined;
      out[name] = {
        answer: answered(r),
        ...(id
          ? {
              stored: generic(
                (({ id: _i, uploaded_by, ...rest }) => rest)(
                  await documentRow(id)
                )
              ),
            }
          : {}),
      };
    }
    out["documents made by all of these"] = (await r7Documents()) - docsBefore;
    await pin(REQUEST, 5, "auto-fill mode", out);
  });

  it("the activity line it logs: who, the document, the number of recipients and what the request held", async () => {
    await sweepConsent();
    const r = await send(
      "superadmin",
      requestBody(nextName("log"), {
        consentMode: "autofill",
        fileName: undefined,
        filePath: undefined,
        templateId: CONSENT.templates.waiver,
      })
    );
    expect(r.status, r.text).toBe(201);
    const lines = activityLines(await consentActivity(1)).map((l) => ({
      ...l,
      primary_entity_name: "<R7 name>",
      display_message: String(l.display_message).replace(
        /"R7 [^"]*"/,
        '"<name>"'
      ),
      metadata: { ...l.metadata, fileName: l.metadata?.fileName },
    }));
    await pin(REQUEST, 6, "the activity lines of a request", lines);
    // a refused request logs nothing
    await sweepConsent();
    expect(
      (await send("superadmin", requestBody("R7 x", { recipientIds: [] })))
        .status
    ).toBe(400);
    expect(await consentActivity(0)).toEqual([]);
  });
});

describe("POST /api/consent/resend", () => {
  async function made() {
    const doc = await insertDocument({ file_name: "R7 resend.pdf" });
    const sin = await insertRecord(doc.id, { consentable_id: P.sin });
    const cash = await insertRecord(doc.id, { consentable_id: P.cash });
    const done = await insertRecord(doc.id, {
      consentable_id: P.hybrid,
      status: "completed",
      completed_at: "2026-11-01T15:00:00Z",
      consented_name: "Hana Hybrid",
    });
    // every "sent" date of these records is a day the test knows, so a moved one shows
    const old = "2026-10-20T10:00:00+00:00";
    for (const rec of [sin, cash, done]) {
      const r = await rest(`consent_records?id=eq.${rec.id}`, "PATCH", {
        sent_at: old,
      });
      expect(r.status, r.text).toBe(200);
    }
    return { doc, sin, cash, done, old };
  }

  it("every staff account resends: 200, one e-mail per record whose person has an address, the sent date moves; a jobseeker is refused and nothing is sent or moved", async () => {
    await sweepConsent();
    const { sin, cash, old } = await made();
    const out: Record<string, unknown> = {};
    for (const who of [...ADMIN_TYPE, ...RECRUITER_TYPE] as const) {
      const before = emailsSent().length;
      const r = await call(who, "/api/consent/resend", {
        method: "POST",
        body: { recordIds: [sin.id, cash.id] },
      });
      expect(r.status, `${who}: ${r.text}`).toBe(200);
      out[who] = {
        answer: answered({ ...r, json: r.json }),
        emails: await mailsAfter(before, 2),
      };
    }
    for (const who of [...ADMIN_TYPE, ...RECRUITER_TYPE])
      expect(out[who], who).toEqual(out.admin);
    expect(new Date((await recordRow(sin.id)).sent_at).toISOString()).not.toBe(
      new Date(old).toISOString()
    );
    // the jobseeker is refused first: nothing moves, nothing is sent
    const stamp = (await recordRow(cash.id)).sent_at;
    const before = emailsSent().length;
    const refused = await call("jobseeker", "/api/consent/resend", {
      method: "POST",
      body: { recordIds: [cash.id] },
    });
    expect(refused.status).toBe(403);
    expect((await recordRow(cash.id)).sent_at).toBe(stamp);
    expect(await newEmails(before, 0)).toEqual([]);
    await pin(RESEND, 1, "who may resend", {
      answer: out.admin,
      sameForEveryStaffAccount: true,
      refused: answered(refused),
      ...(await noTokenAnswers("/api/consent/resend", {
        method: "POST",
        body: { recordIds: [cash.id] },
      })),
    });
  });

  it("what it does with the records it is given: a signed one is sent again, an unknown id is skipped, nobody found is a 404, an id that is not an id is a 500, and a person who is gone gets no e-mail", async () => {
    await sweepConsent();
    const { doc, sin, done } = await made();
    const gone = await insertRecord(doc.id, {
      consentable_id: NO_SUCH_ID,
      consentable_type: "client",
    });
    const out: Record<string, unknown> = {};
    const cases: Array<[string, unknown, number]> = [
      ["a record that is already signed", { recordIds: [done.id] }, 1],
      [
        "one that exists and one nobody has",
        { recordIds: [sin.id, NO_SUCH_ID] },
        1,
      ],
      ["only an id nobody has", { recordIds: [NO_SUCH_ID] }, 0],
      ["a person who is not there", { recordIds: [gone.id] }, 0],
      ["the same id twice", { recordIds: [sin.id, sin.id] }, 1],
      ["an id that is not an id", { recordIds: ["not-an-id"] }, 0],
      ["no ids", {}, 0],
      ["an empty list", { recordIds: [] }, 0],
      ["ids that are not a list", { recordIds: sin.id }, 0],
    ];
    for (const [name, body, mails] of cases) {
      const before = emailsSent().length;
      const r = await call("recruiter", "/api/consent/resend", {
        method: "POST",
        body,
      });
      out[name] = {
        answer: answered(r),
        emails: await mailsAfter(before, mails),
      };
    }
    const rec = await recordRow(done.id);
    out["the signed record after the resend"] = generic({
      status: rec.status,
      completed_at: rec.completed_at,
      consented_name: rec.consented_name,
      sentAtMoved: new Date(rec.sent_at).getTime() > Date.now() - 600_000,
    });
    await pin(RESEND, 2, "which records are sent", out);
  });

  it("a record of an inactive document is sent again too, and the activity line it logs: the number of ids the body held", async () => {
    await sweepConsent();
    const doc = await insertDocument({
      file_name: "R7 retired resend.pdf",
      is_active: false,
    });
    const rec = await insertRecord(doc.id, { consentable_id: P.corp });
    const before = emailsSent().length;
    const r = await call("recruiter", "/api/consent/resend", {
      method: "POST",
      body: { recordIds: [rec.id, NO_SUCH_ID] },
    });
    expect(r.status, r.text).toBe(200);
    const mails = await mailsAfter(before, 1);
    const lines = activityLines(await consentActivity(1)).map((l) => ({
      ...l,
      metadata: { ...l.metadata, recordIds: "<ids>" },
    }));
    await pin(RESEND, 3, "an inactive document and the activity line", {
      answer: answered(r),
      emails: mails,
      activity: lines,
    });
  });
});
