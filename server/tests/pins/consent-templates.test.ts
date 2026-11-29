// API pins for the consent templates (R-7, recorded on the code as it is, before the split):
//   GET    /api/consent/templates               the list (active ones; the inactive ones too for the admin and super admin)
//   POST   /api/consent/templates               make one (a PDF and where the name and date go)
//   DELETE /api/consent/templates/:templateId   remove one
//
// The list is `authorizeRoles(["admin", "recruiter"])`: all eight staff accounts, a jobseeker is refused. `includeInactive`
// only counts for the accounts whose user type is admin (the other six get the active ones whatever they ask). Make and
// delete are `authorizeRoles(["admin"])`: the admin and the super admin; the six recruiter-type accounts and a jobseeker
// get a 403. The page that uses them is for the super admin only (docs/role-access-control.md). Nothing is logged for
// any of the three. Writes only on templates named "R7 ..." (removed in beforeAll and afterAll).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matrix, noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import {
  ADMIN_TYPE,
  answered,
  CONSENT,
  consentActivity,
  documentRow,
  expectSeedUnchanged,
  FIELDS,
  generic,
  insertDocument,
  nextName,
  NO_SUCH_ID,
  RECRUITER_TYPE,
  rows,
  seedState,
  sweepConsent,
  templateRow,
  call,
  type Body,
} from "./consent-helpers";

const LIST = "api-consent-templates-list";
const MAKE = "api-consent-templates-create";
const DEL = "api-consent-templates-delete";

let seeded: Awaited<ReturnType<typeof seedState>>;
beforeAll(async () => {
  await sweepConsent();
  seeded = await seedState();
});
afterAll(async () => {
  await sweepConsent();
  await expectSeedUnchanged(seeded);
});

const ask = async (path: string, who: "admin" | "recruiter" = "admin") =>
  answered(await call(who, path));
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();

describe("GET /api/consent/templates", () => {
  it("every staff account gets the same list, the newest first, the retired template left out; a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix("/api/consent/templates", STAFF_ROLES);
    expect(out.refused.jobseeker.status).toBe(403);
    await pin(LIST, 1, "the default list for every role", {
      ...out,
      ...(await noTokenAnswers("/api/consent/templates")),
    });
  });

  it("includeInactive adds the retired template for the admin and the super admin only; the other six get the same list as without it", async () => {
    const path = "/api/consent/templates?includeInactive=true";
    const out: Record<string, unknown> = {};
    for (const who of [...ADMIN_TYPE, ...RECRUITER_TYPE])
      out[who] = answered(await call(who, path));
    for (const who of ADMIN_TYPE) expect(out[who]).toEqual(out.admin);
    for (const who of RECRUITER_TYPE)
      expect(out[who]).toEqual(
        await ask("/api/consent/templates", "recruiter")
      );
    out.other = {
      false: await ask("/api/consent/templates?includeInactive=false"),
      TRUE: await ask("/api/consent/templates?includeInactive=TRUE"),
      "1": await ask("/api/consent/templates?includeInactive=1"),
    };
    await pin(LIST, 2, "include inactive", out);
  });

  it("the search box looks in name, description and file name; text that is part of the filter syntax", async () => {
    const cases: Array<[string, string]> = [
      ["name", "waiver"],
      ["description", "synthetic"],
      ["file name", "autofill-agreement"],
      ["spaces around the text", "  Waiver  "],
      ["only spaces", "   "],
      ["nothing matches", "no-such-template"],
      ["a comma", "Seed, Waiver"],
      ["a comma and a filter written into the text", "zzz,id.not.is.null"],
      ["a percent sign", "%"],
      ["an underscore", "_"],
      ["a bracket", "Seed (Waiver"],
      ["a quote", 'Seed "Waiver'],
      ["a dot and a star", "*.pdf"],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, term] of cases)
      out[name] = await ask(
        `/api/consent/templates?${qs({ search: term, includeInactive: "true" })}`
      );
    await pin(LIST, 3, "the search box", out);
  });
});

const validBody = (name: string, over: Body = {}): Body => ({
  templateName: name,
  templateDescription: "R7 pin template",
  fileName: "R7 waiver.pdf",
  filePath: "r7pin/waiver.pdf",
  fieldMappings: FIELDS,
  isActive: true,
  ...over,
});

describe("POST /api/consent/templates", () => {
  it("the admin and the super admin make a template: 201, the same stored row, the maker is the caller; the six recruiter-type accounts and a jobseeker are refused and nothing is made", async () => {
    await sweepConsent();
    const out: Record<string, unknown> = {};
    const stored: Record<string, any> = {};
    for (const who of ADMIN_TYPE) {
      const r = await call(who, "/api/consent/templates", {
        method: "POST",
        body: validBody(`R7 ${who} template`),
      });
      expect(r.status, `${who}: ${r.text}`).toBe(201);
      const row = await templateRow(r.json.template.id);
      stored[who] = row;
      out[who] = answered(r);
    }
    const [a, s] = [stored.admin, stored.superadmin];
    expect(a.created_by).not.toBe(s.created_by);
    const bare = (row: Record<string, any>) =>
      generic({
        ...row,
        id: "<id>",
        created_by: "<who>",
        template_name: "<n>",
      });
    expect(bare(a)).toEqual(bare(s));
    const refused: Record<string, unknown> = {};
    for (const who of [...RECRUITER_TYPE, "jobseeker"] as const) {
      const r = await call(who, "/api/consent/templates", {
        method: "POST",
        body: validBody(nextName("refused")),
      });
      expect(r.status, who).toBe(403);
      refused[who] = answered(r);
    }
    expect(
      (await rows("consent_document_templates", "template_name=like.R7*"))
        .length
    ).toBe(2);
    await pin(MAKE, 1, "who may make a template", {
      stored: generic({ ...a, created_by: "<who>", template_name: "<n>" }),
      answers: { admin: out.admin, superadmin: out.superadmin },
      refused,
      ...(await noTokenAnswers("/api/consent/templates", {
        method: "POST",
        body: validBody("x"),
      })),
    });
  });

  it("what the server checks: the name, the file, the field setup (one by one) and what it fills in", async () => {
    await sweepConsent();
    const cases: Array<[string, Body]> = [
      ["a name of one character", validBody("x")],
      ["a name of two characters", validBody("R7")],
      ["no name", { ...validBody(""), templateName: undefined }],
      ["a name that is not text", validBody("", { templateName: 12 })],
      ["a name with spaces around it", validBody("  R7 spaced  ")],
      ["no file name", validBody("R7 nofile", { fileName: undefined })],
      ["no file path", validBody("R7 nopath", { filePath: undefined })],
      [
        "a file that is not a pdf",
        validBody("R7 docx", { fileName: "waiver.docx" }),
      ],
      ["a pdf in capitals", validBody("R7 caps", { fileName: "WAIVER.PDF" })],
      [
        "no field setup",
        validBody("R7 nofields", { fieldMappings: undefined }),
      ],
      [
        "a field setup that is not a list",
        validBody("R7 notlist", { fieldMappings: "x" }),
      ],
      ["an empty list", validBody("R7 empty", { fieldMappings: [] })],
      [
        "only a name field",
        validBody("R7 nameonly", { fieldMappings: [FIELDS[0]] }),
      ],
      [
        "only a date field",
        validBody("R7 dateonly", { fieldMappings: [FIELDS[1]] }),
      ],
      [
        "a field that is not an object",
        validBody("R7 junk", { fieldMappings: [FIELDS[0], "x"] }),
      ],
      [
        "a field type nobody knows",
        validBody("R7 type", {
          fieldMappings: [FIELDS[0], { ...FIELDS[1], fieldType: "signature" }],
        }),
      ],
      [
        "the type given as `key`",
        validBody("R7 key", {
          fieldMappings: [
            { ...FIELDS[0], fieldType: undefined, key: "consentedName" },
            { ...FIELDS[1], fieldType: undefined, key: "consentDate" },
          ],
        }),
      ],
      [
        "page 0",
        validBody("R7 p0", {
          fieldMappings: [{ ...FIELDS[0], page: 0 }, FIELDS[1]],
        }),
      ],
      [
        "page 1.5",
        validBody("R7 p15", {
          fieldMappings: [{ ...FIELDS[0], page: 1.5 }, FIELDS[1]],
        }),
      ],
      [
        "a page as text",
        validBody("R7 ptext", {
          fieldMappings: [{ ...FIELDS[0], page: "2" }, FIELDS[1]],
        }),
      ],
      [
        "x over 1",
        validBody("R7 x2", {
          fieldMappings: [{ ...FIELDS[0], xPct: 1.01 }, FIELDS[1]],
        }),
      ],
      [
        "x exactly 1 and y exactly 0",
        validBody("R7 edge", {
          fieldMappings: [{ ...FIELDS[0], xPct: 1, yPct: 0 }, FIELDS[1]],
        }),
      ],
      [
        "y below 0",
        validBody("R7 yneg", {
          fieldMappings: [{ ...FIELDS[0], yPct: -0.1 }, FIELDS[1]],
        }),
      ],
      [
        "a size of 5",
        validBody("R7 s5", {
          fieldMappings: [{ ...FIELDS[0], size: 5 }, FIELDS[1]],
        }),
      ],
      [
        "a size of 6 and one of 72",
        validBody("R7 s672", {
          fieldMappings: [
            { ...FIELDS[0], size: 6 },
            { ...FIELDS[1], size: 72 },
          ],
        }),
      ],
      [
        "a size of 73",
        validBody("R7 s73", {
          fieldMappings: [FIELDS[0], { ...FIELDS[1], size: 73 }],
        }),
      ],
      [
        "no size, no id, no label",
        validBody("R7 bare", {
          fieldMappings: [
            { fieldType: "consentedName", page: 1, xPct: 0.1, yPct: 0.1 },
            { fieldType: "consentDate", page: 2, xPct: 0.1, yPct: 0.2 },
          ],
        }),
      ],
      [
        "an id of spaces and a label that is not text",
        validBody("R7 ids", {
          fieldMappings: [
            { ...FIELDS[0], id: "   ", label: 5 },
            { ...FIELDS[1], id: " keep " },
          ],
        }),
      ],
      [
        "two name fields",
        validBody("R7 two", {
          fieldMappings: [FIELDS[0], FIELDS[0], FIELDS[1]],
        }),
      ],
      ["inactive", validBody("R7 off", { isActive: false })],
      ["isActive as text", validBody("R7 offtext", { isActive: "false" })],
      [
        "an empty description",
        validBody("R7 nodesc", { templateDescription: "   " }),
      ],
      [
        "a description that is not text",
        validBody("R7 descnum", { templateDescription: 5 }),
      ],
      [
        "text that the input cleaning changes",
        validBody("R7 <b>bold</b> & co", {
          templateDescription: '<script>x</script> it\'s "q"',
        }),
      ],
      [
        "a path with a slash and a backslash",
        validBody("R7 slash", { filePath: "a/b\\c.pdf" }),
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, body] of cases) {
      const r = await call("admin", "/api/consent/templates", {
        method: "POST",
        body,
      });
      out[name] = {
        ...answered(r),
        ...(r.status === 201
          ? {
              stored: generic(await templateRow(r.json.template.id)),
            }
          : {}),
      };
    }
    await pin(MAKE, 2, "what is checked, what is cut and what is stored", out);
  });

  it("a template makes no activity row", async () => {
    await sweepConsent();
    expect(
      (
        await call("admin", "/api/consent/templates", {
          method: "POST",
          body: validBody(nextName("log")),
        })
      ).status
    ).toBe(201);
    expect(await consentActivity(0)).toEqual([]);
  });
});

describe("DELETE /api/consent/templates/:templateId", () => {
  async function makeTemplate(tag: string) {
    const r = await call("admin", "/api/consent/templates", {
      method: "POST",
      body: validBody(nextName(tag)),
    });
    expect(r.status, r.text).toBe(201);
    return r.json.template.id as string;
  }

  it("the admin and the super admin delete a template: 200 and the row is gone; the six recruiter-type accounts and a jobseeker are refused and it stays", async () => {
    await sweepConsent();
    const answers: Record<string, unknown> = {};
    for (const who of ADMIN_TYPE) {
      const id = await makeTemplate("del");
      const r = await call(who, `/api/consent/templates/${id}`, {
        method: "DELETE",
      });
      expect(r.status, `${who}: ${r.text}`).toBe(200);
      expect(r.json.deletedId).toBe(id);
      expect(await templateRow(id)).toBeNull();
      answers[who] = answered({ ...r, json: { ...r.json, deletedId: "<id>" } });
    }
    expect(answers.superadmin).toEqual(answers.admin);
    const keep = await makeTemplate("keep");
    const refused: Record<string, unknown> = {};
    for (const who of [...RECRUITER_TYPE, "jobseeker"] as const) {
      const r = await call(who, `/api/consent/templates/${keep}`, {
        method: "DELETE",
      });
      expect(r.status, who).toBe(403);
      expect(await templateRow(keep), `${who} deleted it`).not.toBeNull();
      refused[who] = answered(r);
    }
    await pin(DEL, 1, "who may delete a template", {
      answer: answers.admin,
      refused,
      ...(await noTokenAnswers(`/api/consent/templates/${keep}`, {
        method: "DELETE",
      })),
      "the row is still there after every refusal": true,
    });
  });

  it("a template nobody has is a 404; something that is not an id and an id with a space are answered as they are; a seeded template can be deleted too (the test makes its own)", async () => {
    await sweepConsent();
    const out: Record<string, unknown> = {};
    for (const [name, id] of [
      ["an id nobody has", NO_SUCH_ID],
      ["not an id", "not-an-id"],
      ["spaces around a real id", `%20${NO_SUCH_ID}%20`],
      ["a long text", "x".repeat(300)],
    ] as const)
      out[name] = answered(
        await call("admin", `/api/consent/templates/${id}`, {
          method: "DELETE",
        })
      );
    await pin(DEL, 2, "what is refused", out);
    // the seeded template is still there: nothing above could have reached it
    expect(await templateRow(CONSENT.templates.waiver)).not.toBeNull();
  });

  it("a document made from the template keeps its own copy of the field setup and loses the link (the template id becomes empty)", async () => {
    await sweepConsent();
    const id = await makeTemplate("link");
    const doc = await insertDocument({
      file_name: nextName("linked") + ".pdf",
      consent_mode: "autofill",
      autofill_fields: FIELDS,
      template_id: id,
    });
    expect((await documentRow(doc.id)).template_id).toBe(id);
    const r = await call("admin", `/api/consent/templates/${id}`, {
      method: "DELETE",
    });
    expect(r.status).toBe(200);
    const after = await documentRow(doc.id);
    expect(after.template_id).toBeNull();
    await pin(DEL, 3, "the document after its template is deleted", {
      templateId: after.template_id,
      consentMode: after.consent_mode,
      autofillFields: after.autofill_fields,
    });
  });

  it("a delete makes no activity row", async () => {
    await sweepConsent();
    const id = await makeTemplate("dlog");
    expect(
      (
        await call("admin", `/api/consent/templates/${id}`, {
          method: "DELETE",
        })
      ).status
    ).toBe(200);
    expect(await consentActivity(0)).toEqual([]);
  });
});
