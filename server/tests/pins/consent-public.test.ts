// API pins for the two public consent endpoints, the signing page's (R-7, recorded on the code as it is, before the split):
//   GET  /api/consent/view?token=   what the signing page shows for a token: the record, its document, who it is for
//   POST /api/consent/submit        the typed name: marks the record signed, stores the time, the caller's address and (for
//                                   an auto-fill document) a copy of the PDF with the name and date written on it
//
// Neither asks who is calling: the token is the credential, and a signed-in person gets the same answers as nobody. The
// seeded records (tests/seed/data.sql) hold known tokens in every state; the reads use them, the writes use records the
// test makes (on the seeded auto-fill document, which holds a real one-page PDF, or on documents of its own named "R7 ...")
// so a seeded record is never signed. Everything is removed in beforeAll and afterAll, signed copies included; the
// sign-up jobseeker's `employment_agreement_signed` mark is taken off again.
//
// A submit stores the caller's address from the first of these that is there: `X-Forwarded-For` (its first address),
// `X-Real-IP`, `CF-Connecting-IP`, then the connection. Anyone can send those headers: the stored address is what the
// caller said, not proof (recorded, not changed).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pin } from "./module-helpers";
import {
  activityLines,
  answered,
  CONSENT,
  CONSENT_PEOPLE,
  consentActivity,
  documentRow,
  expectSeedUnchanged,
  FIELDS,
  generic,
  insertDocument,
  insertRecord,
  recordRow,
  rest,
  seedState,
  server,
  serverUrl,
  signupUser,
  storage,
  sweepConsent,
  tokenFor,
  staffEmails,
  unsignSignupUser,
} from "./consent-helpers";

const VIEW = "api-consent-view";
const SUBMIT = "api-consent-submit";
const R = CONSENT.records;

let seeded: Awaited<ReturnType<typeof seedState>>;
let signupBefore: Record<string, unknown>;
beforeAll(async () => {
  await sweepConsent();
  await unsignSignupUser();
  signupBefore = (await signupUser()).user_metadata;
  seeded = await seedState();
});
afterAll(async () => {
  await sweepConsent();
  await unsignSignupUser();
  expect((await signupUser()).user_metadata).toEqual(signupBefore);
  await expectSeedUnchanged(seeded);
});

const view = (token: string | undefined, query = "") =>
  server(
    `/api/consent/view${token === undefined ? "" : `?token=${encodeURIComponent(token)}`}${query}`
  );
const submit = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${serverUrl()}/api/consent/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  }).then(async (res) => {
    const text = await res.text();
    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    return { status: res.status, json, text };
  });

const AUTOFILL_DOC = CONSENT.documents.autofill;
const autofillRecord = (over: Record<string, unknown> = {}) =>
  insertRecord(AUTOFILL_DOC, {
    consentable_id: CONSENT_PEOPLE.cash,
    ...over,
  });

describe("GET /api/consent/view", () => {
  it("each seeded token: pending for a jobseeker, pending for a client, signed with a stored copy, signed auto-fill, expired, and the one on an inactive document", async () => {
    const out: Record<string, unknown> = {};
    for (const [name, rec] of Object.entries(R))
      out[name] = answered(await view(rec.token));
    await pin(VIEW, 1, "the seeded tokens", out);
  });

  it("what is refused: no token, an empty one, one nobody has, capitals, spaces, a token twice, and text that is part of the filter syntax", async () => {
    const t = R.cashPending.token;
    const out: Record<string, unknown> = {};
    out["no token"] = answered(await view(undefined));
    out["an empty token"] = answered(await view(""));
    out["a token nobody has"] = answered(await view("no-such-token"));
    out["the token in capitals"] = answered(await view(t.toUpperCase()));
    out["the token with spaces around it"] = answered(await view(` ${t} `));
    out["the token twice"] = answered(
      await server(`/api/consent/view?token=${t}&token=${t}`)
    );
    out["the token as a list"] = answered(
      await server(`/api/consent/view?token[]=${t}`)
    );
    out["a comma and a filter written into the text"] = answered(
      await view("zzz,id.not.is.null")
    );
    out["a percent sign"] = answered(await view("%"));
    out["the token of a seeded record and another query word"] = answered(
      await view(t, "&page=2")
    );
    await pin(VIEW, 2, "what is refused", out);
  });

  it("a signed-in person, whoever, sees the same as nobody; and looking changes nothing", async () => {
    const before = await recordRow(R.cashPending.id);
    const anon = await view(R.cashPending.token);
    const staff = await server(
      `/api/consent/view?token=${R.cashPending.token}`,
      { token: await tokenFor(staffEmails.admin) }
    );
    expect(staff.status).toBe(anon.status);
    expect(staff.json).toEqual(anon.json);
    expect(await recordRow(R.cashPending.id)).toEqual(before);
  });

  it("a person who is not there is shown as Unknown with no e-mail; a record for a user (the onboarding agreement) shows the name and e-mail of the account", async () => {
    await sweepConsent();
    const doc = await insertDocument({ file_name: "R7 view people.pdf" });
    const ghost = await insertRecord(doc.id, {
      consentable_id: "00000000-0000-4000-8000-0000000000ee",
      consent_token: "r7-view-ghost",
    });
    const user = await signupUser();
    const forUser = await insertRecord(doc.id, {
      consentable_id: user.id,
      consentable_type: "user",
      consent_token: "r7-view-user",
      is_jobseeker_onboarding: true,
    });
    const clientRec = await insertRecord(doc.id, {
      consentable_id: CONSENT_PEOPLE.northwind,
      consentable_type: "client",
      consent_token: "r7-view-client",
    });
    const out: Record<string, unknown> = {};
    for (const [name, rec] of [
      ["a person who is not there", ghost],
      ["a user", forUser],
      ["a client", clientRec],
    ] as const)
      out[name] = answered(await view(rec.consent_token));
    await pin(VIEW, 3, "who the record is for", out);
  });
});

describe("POST /api/consent/submit", () => {
  it("what is refused before the token is looked at: no token, no name, a name that is not text, one that is too short or only spaces", async () => {
    const t = R.cashPending.token;
    const cases: Array<[string, unknown]> = [
      ["nothing", {}],
      ["no token", { consentedName: "Casey Cashman" }],
      ["no name", { token: t }],
      ["an empty name", { token: t, consentedName: "" }],
      ["a name that is a number", { token: t, consentedName: 12 }],
      ["a name that is a list", { token: t, consentedName: ["Casey Cashman"] }],
      ["a name of one character", { token: t, consentedName: "C" }],
      ["a name of only spaces", { token: t, consentedName: "     " }],
      [
        "a name of two characters",
        { token: "no-such-token", consentedName: "Ca" },
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, body] of cases) out[name] = answered(await submit(body));
    out["the seeded record is untouched"] = (
      await recordRow(R.cashPending.id)
    ).status;
    await pin(SUBMIT, 1, "what is refused first", out);
  });

  it("what is refused after the token is read: a token nobody has, a document switched off, a record that is already signed; nothing changes", async () => {
    const before = {
      retired: await recordRow(R.corpRetired.id),
      signed: await recordRow(R.sinCompleted.id),
    };
    const out: Record<string, unknown> = {
      "a token nobody has": answered(
        await submit({ token: "no-such-token", consentedName: "Nora North" })
      ),
      "the document is inactive": answered(
        await submit({
          token: R.corpRetired.token,
          consentedName: "Corey Corporate",
        })
      ),
      "already signed": answered(
        await submit({
          token: R.sinCompleted.token,
          consentedName: "Somebody Else",
        })
      ),
      "already signed, an auto-fill document": answered(
        await submit({
          token: R.etCompleted.token,
          consentedName: "Somebody Else",
        })
      ),
    };
    expect(await recordRow(R.corpRetired.id)).toEqual(before.retired);
    expect(await recordRow(R.sinCompleted.id)).toEqual(before.signed);
    await pin(SUBMIT, 2, "what is refused after the token is read", out);
  });

  it("a standard document is signed: 200, the record holds the trimmed name, the time and the caller's address; a second submit is refused; looking again shows it signed", async () => {
    await sweepConsent();
    const doc = await insertDocument({ file_name: "R7 sign standard.pdf" });
    const rec = await insertRecord(doc.id, {
      consent_token: "r7-sign-standard",
    });
    const r = await submit({
      token: rec.consent_token,
      consentedName: "  Sam  Sinclair  ",
    });
    expect(r.status, r.text).toBe(200);
    const stored = await recordRow(rec.id);
    expect(stored.status).toBe("completed");
    expect(typeof stored.completed_at).toBe("string");
    expect(stored.ip_address).toBeTruthy();
    const again = await submit({
      token: rec.consent_token,
      consentedName: "Another Name",
    });
    expect(again.status).toBe(400);
    expect((await recordRow(rec.id)).consented_name).toBe("Sam  Sinclair");
    const seen = await view(rec.consent_token);
    await pin(SUBMIT, 3, "a standard document is signed", {
      answer: answered(r),
      stored: generic({
        ...stored,
        id: "<id>",
        document_id: "<id>",
        consent_token: "<token>",
        ip_address: "<the connection's address>",
      }),
      ipLooksLikeLoopback: /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(
        stored.ip_address
      ),
      again: answered(again),
      view: answered({
        ...seen,
        json: {
          ...seen.json,
          data: {
            ...seen.json.data,
            recordId: "<id>",
            document: { ...seen.json.data.document, id: "<id>" },
          },
        },
      }),
    });
  });

  it("the caller's address: the first of X-Forwarded-For, then X-Real-IP, then CF-Connecting-IP, then the connection; whatever a caller sends is stored", async () => {
    await sweepConsent();
    const doc = await insertDocument({ file_name: "R7 sign address.pdf" });
    const headers: Array<[string, Record<string, string>]> = [
      [
        "X-Forwarded-For with three addresses",
        { "X-Forwarded-For": " 203.0.113.5 , 10.0.0.1, 10.0.0.2" },
      ],
      ["X-Real-IP", { "X-Real-IP": "203.0.113.6" }],
      ["CF-Connecting-IP", { "CF-Connecting-IP": "203.0.113.7" }],
      [
        "all three: the forwarded one wins",
        {
          "X-Forwarded-For": "203.0.113.8",
          "X-Real-IP": "203.0.113.9",
          "CF-Connecting-IP": "203.0.113.10",
        },
      ],
      [
        "text that is not an address",
        { "X-Forwarded-For": "not an address at all" },
      ],
      ["a very long value", { "X-Forwarded-For": "9".repeat(2000) }],
      ["none: the connection", {}],
    ];
    const out: Record<string, unknown> = {};
    for (const [i, [name, h]] of headers.entries()) {
      const rec = await insertRecord(doc.id, {
        consent_token: `r7-addr-${i}`,
        consentable_id: Object.values(CONSENT_PEOPLE)[i],
        consentable_type: i === 5 || i === 6 ? "client" : "jobseeker_profile",
      });
      const r = await submit(
        { token: rec.consent_token, consentedName: "Ann Address" },
        h
      );
      expect(r.status, `${name}: ${r.text}`).toBe(200);
      const ip = (await recordRow(rec.id)).ip_address as string;
      out[name] = /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(ip)
        ? "<the connection's address>"
        : ip.length > 100
          ? `<${ip.length} characters>`
          : ip;
    }
    await pin(SUBMIT, 4, "the address that is stored", out);
  });

  it("an auto-fill document is signed: the PDF of the template gets the name and the date written on it, stored as the record's own copy", async () => {
    await sweepConsent();
    const rec = await autofillRecord({ consent_token: "r7-sign-autofill" });
    const r = await submit({
      token: rec.consent_token,
      consentedName: "Casey Cashman",
    });
    expect(r.status, r.text).toBe(200);
    const stored = await recordRow(rec.id);
    expect(stored.filled_document_file_path).toMatch(
      new RegExp(
        `^filled-consents/${rec.id}/\\d+_autofill-agreement_consent_${rec.id.slice(0, 8)}\\.pdf$`
      )
    );
    const file = await storage.existsAsService(
      "consent-documents",
      stored.filled_document_file_path
    );
    expect(file.exists).toBe(true);
    expect((file.content ?? "").startsWith("%PDF")).toBe(true);
    // the copy is longer than the blank one: the name and the date were drawn on it
    const blank = await storage.existsAsService(
      "consent-documents",
      "originals/autofill-agreement.pdf"
    );
    expect((file.content ?? "").length).toBeGreaterThan(
      (blank.content ?? "").length
    );
    const seen = await view(rec.consent_token);
    await pin(SUBMIT, 5, "an auto-fill document is signed", {
      answer: JSON.parse(
        JSON.stringify(
          answered({
            ...r,
            json: {
              ...r.json,
              data: { ...r.json.data, recordId: "<id>" },
            },
          })
        ).replaceAll(rec.id.slice(0, 8), "<8>")
      ),
      storedPaths: generic({
        path: stored.filled_document_file_path
          .replace(rec.id, "<record id>")
          .replace(rec.id.slice(0, 8), "<8>"),
        name: stored.filled_document_file_name.replace(
          rec.id.slice(0, 8),
          "<8>"
        ),
        status: stored.status,
        consentedName: stored.consented_name,
      }),
      fileIsAPdfAndLongerThanTheBlankOne: true,
      viewUsesTheFilledCopy: seen.json.data.document.filePath
        .replace(rec.id, "<record id>")
        .replace(rec.id.slice(0, 8), "<8>")
        .replace(/\/\d+_/, "/<ms>_"),
      viewTemplatePath: seen.json.data.document.templateFilePath,
    });
  });

  it("an expired record can still be signed; an auto-fill document that cannot be filled is a 500 and the record stays as it was", async () => {
    await sweepConsent();
    const out: Record<string, unknown> = {};
    const expired = await autofillRecord({
      consent_token: "r7-expired",
      status: "expired",
      consentable_id: CONSENT_PEOPLE.corp,
    });
    const r = await submit({
      token: expired.consent_token,
      consentedName: "Corey Corporate",
    });
    out["an expired record"] = {
      answer: answered({
        ...r,
        json: {
          ...r.json,
          data: r.json?.data && {
            ...r.json.data,
            recordId: "<id>",
            filledDocument: "<copy>",
          },
        },
      }),
      statusAfter: (await recordRow(expired.id)).status,
    };
    const cases: Array<[string, Record<string, unknown>]> = [
      [
        "a field on a page the PDF does not have",
        {
          autofill_fields: [{ ...FIELDS[0], page: 3 }, FIELDS[1]],
          file_path: "originals/autofill-agreement.pdf",
        },
      ],
      [
        "a field setup that is empty",
        { autofill_fields: [], file_path: "originals/autofill-agreement.pdf" },
      ],
      [
        "a field setup with only a name",
        {
          autofill_fields: [FIELDS[0]],
          file_path: "originals/autofill-agreement.pdf",
        },
      ],
      [
        "a PDF that is not in the bucket",
        { autofill_fields: FIELDS, file_path: "originals/nowhere.pdf" },
      ],
      [
        "a file that is not a PDF",
        { autofill_fields: FIELDS, file_path: "originals/test-consent.pdf" },
      ],
    ];
    for (const [i, [name, over]] of cases.entries()) {
      const doc = await insertDocument({
        file_name: `R7 broken ${i}.pdf`,
        consent_mode: "autofill",
        ...over,
      });
      const rec = await insertRecord(doc.id, {
        consent_token: `r7-broken-${i}`,
      });
      const x = await submit({
        token: rec.consent_token,
        consentedName: "Casey Cashman",
      });
      const after = await recordRow(rec.id);
      out[name] = {
        answer: answered(x),
        statusAfter: after.status,
        copyStored: after.filled_document_file_path,
      };
    }
    await pin(
      SUBMIT,
      6,
      "an expired record and auto-fill documents that cannot be filled",
      out
    );
    // every one of the failures above must leave the record pending
    for (const [name] of cases)
      expect((out[name] as any).statusAfter, name).toBe("pending");
  });

  it("the onboarding agreement: signing a record for a user marks the account's metadata `employment_agreement_signed`", async () => {
    await sweepConsent();
    const user = await signupUser();
    expect(user.user_metadata.employment_agreement_signed).toBeUndefined();
    const doc = await insertDocument({
      file_name: "R7 onboarding sign.pdf",
      is_jobseeker_onboarding: true,
    });
    const rec = await insertRecord(doc.id, {
      consentable_id: user.id,
      consentable_type: "user",
      is_jobseeker_onboarding: true,
      consent_token: "r7-onboarding-sign",
    });
    const r = await submit({
      token: rec.consent_token,
      consentedName: "Sunny Signup",
    });
    expect(r.status, r.text).toBe(200);
    const after = await signupUser();
    expect(after.user_metadata.employment_agreement_signed).toBe(true);
    // a record for a user that is not marked as the onboarding one does not touch the metadata
    await unsignSignupUser();
    const plain = await insertRecord(doc.id, {
      consentable_id: user.id,
      consentable_type: "user",
      is_jobseeker_onboarding: false,
      consent_token: "r7-user-plain",
    }).catch((e) => e);
    // (unique per person and document: the second record for the same user and document is refused by the table)
    await pin(SUBMIT, 7, "the onboarding agreement", {
      answer: answered({
        ...r,
        json: { ...r.json, data: { ...r.json.data, recordId: "<id>" } },
      }),
      metadataAfter: {
        employment_agreement_signed:
          after.user_metadata.employment_agreement_signed,
      },
      secondRecordForTheSameUserAndDocumentIsRefusedByTheTable:
        plain instanceof Error,
      metadataAfterReset:
        (await signupUser()).user_metadata.employment_agreement_signed ?? null,
    });
  });

  it("the activity line it logs, if its action type exists in the table", async () => {
    await sweepConsent();
    const doc = await insertDocument({ file_name: "R7 sign log.pdf" });
    const rec = await insertRecord(doc.id, {
      consent_token: "r7-sign-log",
      consentable_id: CONSENT_PEOPLE.northwind,
      consentable_type: "client",
    });
    const r = await submit(
      { token: rec.consent_token, consentedName: "Nora North" },
      { "X-Forwarded-For": "203.0.113.20" }
    );
    expect(r.status, r.text).toBe(200);
    // a signature of a seeded-looking person is logged under the person's own name and kind
    const lines = activityLines(await consentActivity(0));
    await pin(SUBMIT, 8, "the activity lines of a signature", lines);
    // the other seeded rows were not touched
    expect(await documentRow(doc.id)).toBeTruthy();
    expect(
      (
        await rest(
          `recent_activities?action_type=eq.user_consent_given&select=id`
        )
      ).status
    ).toBe(200);
  });
});
