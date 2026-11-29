// API pins for the two consent endpoints that check only that somebody is signed in (R-7, recorded on the code as it is,
// before the split):
//   GET /api/consent/entity-records/:consentableId   every consent record of one person (the jobseeker profile and the
//                                                    client view call it)
//   GET /api/consent/jobseeker-onboarding-consent    the signed-in jobseeker's employment agreement record; makes it, and
//                                                    e-mails the jobseeker, the first time
//
// SECURITY (inbox 104): `entity-records` has `authenticateToken` and no role check, although docs/features/digital-consent.md
// lists it for "admin, recruiter". Any signed-in account, a jobseeker too, gets the records of ANY person, for any id: the
// secret signing token (`consent_token`), the address the person signed from, the name they typed and where the signed
// copy is stored. A jobseeker reading another jobseeker's pending record holds the link that signs for them. These pins
// store today's answers: the jobseeker's own id, another jobseeker's id and a client's id all answer 200 with everything.
// A fix (a role check, and for a jobseeker only their own profile, without the token) changes the pins named in
// ops/inbox.md row 104. Nothing is fixed here.
//
// The onboarding endpoint is a GET that writes: it needs an active template named "employmentAgreement" (the seed has none
// on purpose: the jobseeker screens read it on sign-in), so each pin makes it and `sweepConsent` removes it, the shared
// onboarding document and the records. The mail goes to the account's own address through the outbound recorder.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matrix, noTokenAnswers, pin, ROLES } from "./module-helpers";
import {
  answered,
  call,
  CONSENT,
  CONSENT_PEOPLE,
  emailsSent,
  expectSeedUnchanged,
  FIELDS,
  generic,
  mailOf,
  newEmails,
  rest,
  rows,
  seedState,
  signupUser,
  sweepConsent,
  RECRUITER_TYPE,
  ADMIN_TYPE,
  type Who,
} from "./consent-helpers";

const ENTITY = "api-consent-entity-records";
const ONBOARDING = "api-consent-onboarding";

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
const ask = async (path: string, who: Who = "admin") =>
  answered(await call(who, path));
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const entity = (id: string, q: Record<string, string> = {}) =>
  `/api/consent/entity-records/${id}?${qs(q)}`;

describe("GET /api/consent/entity-records/:consentableId", () => {
  it("every staff account gets the same records, newest first: the secret token, the address and the stored copy included; a jobseeker is NOT refused, and neither is any other signed-in account (security, inbox 104)", async () => {
    const out = await matrix(entity(P.sin), ROLES);
    // matrix fails when an allowed account differs: all nine are in `allowed` and got the same answer
    expect(out.refused).toEqual({});
    expect(out.answer.status).toBe(200);
    const seen = (out.answer.answer as any).records as any[];
    expect(seen.every((x) => x.consent_token)).toBe(true);
    expect(seen.some((x) => x.ip_address && x.filled_document_file_path)).toBe(
      true
    );
    await pin(ENTITY, 1, "every account, a jobseeker too", {
      ...out,
      ...(await noTokenAnswers(entity(P.sin))),
    });
  });

  it("a jobseeker reads their own records and ANOTHER jobseeker's, and a client's: all 200 with every field, the signing token included (security)", async () => {
    const out: Record<string, unknown> = {};
    // js:sin owns profile 41; the others' profiles and the client are not theirs
    out["sin reads their own profile"] = await ask(entity(P.sin), "js:sin");
    out["sin reads Casey's profile (pending: the token signs for Casey)"] =
      await ask(entity(P.cash), "js:sin");
    out["cash reads Sam's profile"] = await ask(entity(P.sin), "js:cash");
    out["sin reads the client's records"] = await ask(
      entity(P.pacific, { consentableType: "client" }),
      "js:sin"
    );
    out["the jobseeker without a profile reads Hana's records"] = await ask(
      entity(P.hybrid),
      "js:signup"
    );
    const admin = await ask(entity(P.cash));
    expect(
      out["sin reads Casey's profile (pending: the token signs for Casey)"]
    ).toEqual(admin);
    // the token it returns is the one the public signing page accepts: a jobseeker could sign for Casey
    const token = (admin as any).answer.records[0].consent_token as string;
    expect(token).toBe(CONSENT.records.cashPending.token);
    await pin(ENTITY, 2, "a jobseeker reads other people's records", out);
  });

  it("the person a record is for: a jobseeker profile (the default), a client, an account (the onboarding kind) and a type nobody has", async () => {
    const out: Record<string, unknown> = {};
    out["default type, a client's id"] = await ask(entity(P.pacific));
    out["client type"] = await ask(
      entity(P.pacific, { consentableType: "client" })
    );
    out["client type, a profile id"] = await ask(
      entity(P.sin, { consentableType: "client" })
    );
    out["a type nobody has"] = await ask(
      entity(P.sin, { consentableType: "position" })
    );
    out["an id nobody has"] = await ask(
      entity("00000000-0000-4000-8000-0000000000ee")
    );
    out["not an id"] = await ask(entity("not-an-id"));
    out["a profile with several records"] = await ask(entity(P.sin));
    await pin(ENTITY, 3, "whose records", out);
  });

  it("the search box, the status filter and paging; text that is part of the filter syntax", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["status: completed", { statusFilter: "completed" }],
      ["status: pending", { statusFilter: "pending" }],
      ["status: expired", { statusFilter: "expired" }],
      ["status: a word nobody has", { statusFilter: "sent" }],
      ["search: a document name", { search: "agreement" }],
      ["search: the name signed", { search: "Sinclair" }],
      ["search: capitals", { search: "SAM" }],
      ["search: nothing", { search: "no-such-thing" }],
      ["search: a comma", { search: "a, b" }],
      [
        "search: a comma and a filter written into the text",
        { search: "zzz,id.not.is.null" },
      ],
      ["search: a percent sign", { search: "%" }],
      ["search: an underscore", { search: "_" }],
      ["search: a bracket", { search: "(" }],
      ["search: a quote", { search: '"' }],
      [
        "search and status together",
        { search: "consent", statusFilter: "completed" },
      ],
      ["page 1 of 2", { page: "1", limit: "2" }],
      ["page 2 of 2", { page: "2", limit: "2" }],
      ["page 3, past the end", { page: "3", limit: "2" }],
      ["limit 1", { limit: "1" }],
      ["a limit larger than the table", { limit: "500" }],
      ["page 0", { page: "0", limit: "2" }],
      ["a negative page", { page: "-1", limit: "2" }],
      ["limit 0", { limit: "0" }],
      ["a negative limit", { limit: "-1" }],
      ["limit not a number", { limit: "abc" }],
      ["page not a number", { page: "abc" }],
      ["a decimal limit", { limit: "2.9" }],
    ];
    // Sam Sinclair has two seeded records: the signed one on test-consent.pdf and the expired one on the auto-fill document
    await sweepConsent();
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) out[name] = await ask(entity(P.sin, q));
    await pin(ENTITY, 4, "search, status and paging", out);
  });
});

describe("GET /api/consent/jobseeker-onboarding-consent", () => {
  const PATH = "/api/consent/jobseeker-onboarding-consent";
  const template = async (over: Record<string, unknown> = {}) => {
    const r = await rest("consent_document_templates", "POST", {
      template_name: "employmentAgreement",
      template_description: "R7 pin",
      file_name: "employment-agreement.pdf",
      file_path: "originals/autofill-agreement.pdf",
      field_mappings: FIELDS,
      is_active: true,
      created_by: "00000000-0000-4000-8000-000000000002",
      ...over,
    });
    expect(r.status, r.text).toBe(201);
  };
  const onboardingRows = async () => ({
    documents: (
      await rows(
        "consent_documents",
        "is_jobseeker_onboarding=eq.true&select=*"
      )
    ).length,
    records: (
      await rows("consent_records", "is_jobseeker_onboarding=eq.true&select=*")
    ).length,
  });

  it("only a jobseeker may call it: the eight staff accounts get a 403, no token 401, a bad token 403; nothing is made and nothing is sent", async () => {
    await sweepConsent();
    await template();
    const before = emailsSent().length;
    const refused: Record<string, unknown> = {};
    for (const who of [...ADMIN_TYPE, ...RECRUITER_TYPE] as const) {
      const r = await call(who, PATH);
      expect(r.status, who).toBe(403);
      refused[who] = answered(r);
    }
    expect(await onboardingRows()).toEqual({ documents: 0, records: 0 });
    expect(await newEmails(before, 0)).toEqual([]);
    await pin(ONBOARDING, 1, "who may call it", {
      refused,
      ...(await noTokenAnswers(PATH)),
    });
  });

  it("with no active template named employmentAgreement it is a 404 and nothing is made; the same when the template is switched off", async () => {
    await sweepConsent();
    const out: Record<string, unknown> = {};
    out["no template"] = answered(await call("js:signup", PATH));
    await template({ is_active: false });
    out["an inactive template"] = answered(await call("js:signup", PATH));
    expect(await onboardingRows()).toEqual({ documents: 0, records: 0 });
    await pin(ONBOARDING, 2, "no template", out);
  });

  it("the first call makes the shared document and the jobseeker's record and e-mails them; the second call makes nothing and sends nothing; another jobseeker gets their own record on the same document", async () => {
    await sweepConsent();
    await template();
    const user = await signupUser();
    const out: Record<string, unknown> = {};
    let before = emailsSent().length;
    const first = await call("js:signup", PATH);
    expect(first.status, first.text).toBe(200);
    out["first call"] = {
      answer: answered(first),
      emails: (await newEmails(before, 1)).map((m) => ({
        ...mailOf(m),
        from: m.from,
      })),
      made: await onboardingRows(),
    };
    before = emailsSent().length;
    const second = await call("js:signup", PATH);
    expect(second.json.data.token).toBe(first.json.data.token);
    out["second call"] = {
      answer: answered(second),
      sameTokenAsFirst: true,
      emails: await newEmails(before, 0),
      made: await onboardingRows(),
    };
    before = emailsSent().length;
    const other = await call("js:cash", PATH);
    expect(other.status, other.text).toBe(200);
    expect(other.json.data.token).not.toBe(first.json.data.token);
    expect(other.json.data.document.id).toBe(first.json.data.document.id);
    out["another jobseeker"] = {
      answer: answered(other),
      emails: (await newEmails(before, 1)).map((m) => ({
        ...mailOf(m),
        from: m.from,
      })),
      made: await onboardingRows(),
    };
    const doc = (
      await rows(
        "consent_documents",
        "is_jobseeker_onboarding=eq.true&select=*"
      )
    )[0];
    out["the shared document"] = generic({
      ...doc,
      id: "<id>",
      template_id: "<template>",
      uploaded_by:
        doc.uploaded_by === user.id ? "<the first jobseeker>" : doc.uploaded_by,
    });
    const rec = (
      await rows("consent_records", `consentable_id=eq.${user.id}&select=*`)
    )[0];
    out["the record"] = generic({
      ...rec,
      id: "<id>",
      document_id: "<id>",
      consentable_id: "<the account>",
      consent_token: "<token>",
    });
    await pin(
      ONBOARDING,
      3,
      "the first call, the second call and another jobseeker",
      out
    );
  });

  it("a record that is already signed is answered as it is; the document made for the first jobseeker is shared, an inactive one is replaced by a new one", async () => {
    await sweepConsent();
    await template();
    const out: Record<string, unknown> = {};
    const first = await call("js:signup", PATH);
    expect(first.status, first.text).toBe(200);
    const user = await signupUser();
    // sign it the way the public page does, without touching the account's metadata (the record is not marked)
    const rec = (
      await rows("consent_records", `consentable_id=eq.${user.id}&select=*`)
    )[0];
    expect(
      (
        await rest(`consent_records?id=eq.${rec.id}`, "PATCH", {
          status: "completed",
          completed_at: "2026-11-01T15:00:00Z",
          consented_name: "Sunny Signup",
        })
      ).status
    ).toBe(200);
    out["a signed record"] = answered(await call("js:signup", PATH));
    // the shared document is switched off: the next jobseeker gets a new shared document
    const doc = (
      await rows(
        "consent_documents",
        "is_jobseeker_onboarding=eq.true&select=id"
      )
    )[0];
    expect(
      (
        await rest(`consent_documents?id=eq.${doc.id}`, "PATCH", {
          is_active: false,
        })
      ).status
    ).toBe(200);
    const next = await call("js:cash", PATH);
    expect(next.status, next.text).toBe(200);
    out["the next jobseeker after the document was switched off"] = {
      sameDocumentAsBefore: next.json.data.document.id === doc.id,
      onboardingDocuments: (await onboardingRows()).documents,
    };
    await pin(
      ONBOARDING,
      4,
      "a signed record and a switched-off document",
      out
    );
  });
});
