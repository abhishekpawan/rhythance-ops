// The team-only log of a signed consent (migration 042, DEV-10): a signature on the public link has no signed-in
// person, so `user_consent_given` is never written for it. `POST /api/consent/submit` now also writes one
// `recent_activities` row, action `sign_consent`, category `system` (the dashboard card hides it), that names the signer
// as the actor and the person and document it is for, with the address the signature came from.
//
// The writes are records and documents the test makes (removed by `sweepConsent`, which also removes the log rows).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  CONSENT_PEOPLE,
  insertDocument,
  insertRecord,
  recordRow,
  rest,
  serverUrl,
  sweepConsent,
} from "./consent-helpers";

const submit = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${serverUrl()}/api/consent/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  }).then(async (res) => ({ status: res.status, text: await res.text() }));

const SYSTEM_USER = "00000000-0000-0000-0000-000000000000";

/** The sign_consent rows for one document. The server logs after it has answered, so wait for them. */
async function signRows(documentId: string, atLeast: number) {
  const query = `recent_activities?action_type=eq.sign_consent&secondary_entity_id=eq.${documentId}&select=*&order=created_at.asc`;
  const until = Date.now() + 3000;
  for (;;) {
    const r = await rest(query);
    expect(r.status, r.text).toBe(200);
    if ((r.json as any[]).length >= atLeast || Date.now() > until) break;
    await new Promise((res) => setTimeout(res, 50));
  }
  if (atLeast === 0) await new Promise((res) => setTimeout(res, 600));
  return (await rest(query)).json as any[];
}

const typeRow = {
  code: "sign_consent",
  name: "Sign Consent",
  description: "test copy",
};
const ensureType = () =>
  rest("activity_action_types?on_conflict=code", "POST", typeRow).then(
    () => undefined
  );

beforeAll(async () => {
  await sweepConsent();
  // the type comes from migration 042; this test must not make it
  const type = await rest("activity_action_types?code=eq.sign_consent");
  expect(type.json, "migration 042 adds the action type").toHaveLength(1);
});
afterAll(async () => {
  await ensureType(); // in case the last test stopped between taking the type away and putting it back
  await sweepConsent();
});

describe("a public signing is logged for the team", () => {
  it("writes one system row that names the signer, the person, the document and the address; nothing the card shows", async () => {
    const doc = await insertDocument({ file_name: "DEV10 sign log.pdf" });
    const rec = await insertRecord(doc.id, {
      consent_token: "dev10-sign-log",
      consentable_id: CONSENT_PEOPLE.sin,
      consentable_type: "jobseeker_profile",
    });
    const r = await submit(
      { token: rec.consent_token, consentedName: "  Sam  Sinclair " },
      { "X-Forwarded-For": "203.0.113.77" }
    );
    expect(r.status, r.text).toBe(200);

    const rows = await signRows(doc.id, 1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      action_type: "sign_consent",
      action_verb: "signed",
      category: "system",
      priority: "low",
      status: "completed",
      actor_id: SYSTEM_USER,
      actor_name: "Sam  Sinclair",
      actor_type: "consent_signer",
      primary_entity_type: "jobseeker_profile",
      primary_entity_id: CONSENT_PEOPLE.sin,
      secondary_entity_type: "consent_document",
      secondary_entity_id: doc.id,
      secondary_entity_name: doc.file_name,
    });
    expect(rows[0].primary_entity_name).toBeTruthy();
    expect(rows[0].metadata).toMatchObject({
      recordId: rec.id,
      consentedName: "Sam  Sinclair",
      consentableType: "jobseeker_profile",
      ipAddress: "203.0.113.77",
    });
    // the existing line stays as it was: still none for a public signing, so the client's card shows nothing new
    const card = await rest(
      `recent_activities?action_type=eq.user_consent_given&secondary_entity_id=eq.${doc.id}&select=id`
    );
    expect(card.json).toEqual([]);
  });

  it("logs a client's signing under the client, and a refused signing writes nothing", async () => {
    const doc = await insertDocument({
      file_name: "DEV10 sign log client.pdf",
    });
    const rec = await insertRecord(doc.id, {
      consent_token: "dev10-sign-log-client",
      consentable_id: CONSENT_PEOPLE.northwind,
      consentable_type: "client",
    });
    expect(
      (await submit({ token: "no-such-token", consentedName: "Nora North" }))
        .status
    ).toBe(404);
    expect(
      (await submit({ token: rec.consent_token, consentedName: "N" })).status
    ).toBe(400);
    expect((await submit({ token: rec.consent_token })).status).toBe(400);
    expect((await signRows(doc.id, 0)).length).toBe(0);

    expect(
      (await submit({ token: rec.consent_token, consentedName: "Nora North" }))
        .status
    ).toBe(200);
    // a second try is refused and adds no second row
    expect(
      (await submit({ token: rec.consent_token, consentedName: "Nora North" }))
        .status
    ).toBe(400);
    const rows = await signRows(doc.id, 1);
    await new Promise((res) => setTimeout(res, 400));
    expect(await signRows(doc.id, 0)).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      primary_entity_type: "client",
      primary_entity_id: CONSENT_PEOPLE.northwind,
      actor_name: "Nora North",
    });
  });

  it("the signature still counts when the log row cannot be written", async () => {
    await sweepConsent(); // the earlier tests' log rows would stop the type from being deleted
    const doc = await insertDocument({ file_name: "DEV10 sign log fails.pdf" });
    const rec = await insertRecord(doc.id, {
      consent_token: "dev10-sign-log-fails",
    });
    // without its action type the log insert is refused by the foreign key; the type is put back in the same test
    expect(
      (await rest("activity_action_types?code=eq.sign_consent", "DELETE"))
        .status
    ).toBeLessThan(300);
    try {
      const r = await submit({
        token: rec.consent_token,
        consentedName: "Sam Sinclair",
      });
      expect(r.status, r.text).toBe(200);
      expect((await recordRow(rec.id)).status).toBe("completed");
      expect(await signRows(doc.id, 0)).toHaveLength(0);
    } finally {
      await ensureType();
    }
  });
});
