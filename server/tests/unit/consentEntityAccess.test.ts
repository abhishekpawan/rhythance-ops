// What a jobseeker receives of their own consent records (DEV-9): every field but the signing token and the IP address,
// in the same order. Who may read whose records is pinned through the API (tests/pins/consent-entity.test.ts).
import { describe, expect, it, vi } from "vitest";

// The imports below reach `middleware/auth.ts` and `services/featureFlags.ts`, which exit the process when the
// Supabase address or key is unset (CI runs the unit step with no environment). Fake local values, set before those
// imports run, so the file loads anywhere and `dotenv` never fills them from `server/.env` (as in invoiceDates.test.ts).
vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
  process.env.SUPABASE_ANON_KEY = "unit-test-fake-key"; // middleware/auth.ts
});
import {
  SIGNING_SECRETS,
  withoutSigningSecrets,
} from "../../src/routes/consentEntityAccess.js";

const record = () => ({
  id: "r1",
  document_id: "d1",
  consentable_id: "p1",
  consentable_type: "jobseeker_profile",
  status: "completed",
  consent_token: "secret-token",
  sent_at: "2026-10-01T14:00:00Z",
  completed_at: "2026-10-02T14:00:00Z",
  consented_name: "Sam Sinclair",
  ip_address: "203.0.113.7",
  filled_document_file_path: "signed/r1.pdf",
  consent_documents: { id: "d1", file_name: "terms.pdf" },
});

describe("withoutSigningSecrets", () => {
  it("removes the signing token and the IP address and nothing else", () => {
    const [out] = withoutSigningSecrets([record()]);
    expect(out).not.toHaveProperty("consent_token");
    expect(out).not.toHaveProperty("ip_address");
    const { consent_token, ip_address, ...rest } = record();
    expect(consent_token).toBe("secret-token");
    expect(ip_address).toBe("203.0.113.7");
    expect(out).toEqual(rest);
  });

  it("keeps the order of the other fields and the joined document as it is", () => {
    const [out] = withoutSigningSecrets([record()]);
    expect(Object.keys(out)).toEqual(
      Object.keys(record()).filter(
        (k) => !(SIGNING_SECRETS as readonly string[]).includes(k)
      )
    );
    expect(out.consent_documents).toEqual({ id: "d1", file_name: "terms.pdf" });
  });

  it("removes them when they are null, and leaves a record without them as it is", () => {
    const signedNowhere = {
      ...record(),
      ip_address: null,
      consent_token: null,
    };
    expect(withoutSigningSecrets([signedNowhere])[0]).not.toHaveProperty(
      "ip_address"
    );
    const bare = { id: "r2", status: "pending" };
    expect(withoutSigningSecrets([bare])).toEqual([bare]);
  });

  it("does not change the records it is given", () => {
    const input = [record(), { ...record(), id: "r2" }];
    const out = withoutSigningSecrets(input);
    expect(out).toHaveLength(2);
    expect(out[1].id).toBe("r2");
    expect(input[0].consent_token).toBe("secret-token");
    expect(input[1].ip_address).toBe("203.0.113.7");
  });

  it("an empty list stays empty", () => {
    expect(withoutSigningSecrets([])).toEqual([]);
  });
});
