// API pins for the two public phone-code endpoints (server/src/routes/authPhone.ts, R-10): `send-verification` and
// `verify-otp`. Both take no token (sign-up has no account yet), except `verify-otp` with a `userId`, which needs that
// account's own session. The Twilio stand-in records every text and every check and approves only 000000.
// The limits (per number and per address) are pinned in tests/access/phone-code-endpoints.test.ts; this file pins the
// answers and the writes.
import { afterAll, describe, expect, it } from "vitest";
import { server } from "../support/api";
import { as, noTokenAnswers, ROLES } from "./module-helpers";
import {
  pin,
  countOf,
  freshNumber,
  make,
  readAccount,
  recorded,
  remove,
  scrub,
  type Made,
} from "./auth-helpers";

const SEND = "api-auth-send-verification";
const VERIFY = "api-auth-verify-otp";
const GOOD = "000000";

const made: Made[] = [];
afterAll(async () => {
  await remove(...made);
});

const post = (path: string, body: unknown, token?: string) =>
  server(path, { method: "POST", body, token });
const brief = (r: { status: number; json: any; text: string }) =>
  scrub({ status: r.status, answer: r.json ?? r.text });

describe("POST /api/auth/send-verification", () => {
  it("texts the number it is given, with no token, from any account, written with a +", async () => {
    const out: Record<string, unknown> = {};
    const from = recorded().length;
    out["no number"] = brief(await post("/api/auth/send-verification", {}));
    out["empty number"] = brief(
      await post("/api/auth/send-verification", { phoneNumber: "" })
    );
    const number = freshNumber();
    out["no token"] = brief(
      await post("/api/auth/send-verification", { phoneNumber: number })
    );
    for (const role of ROLES) {
      const r = await as(role, "/api/auth/send-verification", {
        method: "POST",
        body: { phoneNumber: freshNumber() },
      });
      out[`as ${role}`] = brief(r);
    }
    const spaced = freshNumber();
    out["written with spaces"] = brief(
      await post("/api/auth/send-verification", {
        phoneNumber: `${spaced.slice(0, 2)} ${spaced.slice(2, 5)} ${spaced.slice(5)}`,
      })
    );
    const noPlus = freshNumber();
    out["written without the plus"] = brief(
      await post("/api/auth/send-verification", {
        phoneNumber: noPlus.slice(1),
      })
    );
    const texts = recorded()
      .slice(from)
      .filter((e) => e.kind === "sms")
      .map((e) => ({
        channel: e.channel,
        toIsPlus15555580: /^\+15555580\d{3}$/.test(e.to),
      }));
    await pin(SEND, 1, "answers", out);
    await pin(SEND, 2, "texts recorded", { count: texts.length, texts });
  });
});

describe("POST /api/auth/verify-otp", () => {
  it("answers without a userId for any caller: the right code verifies, a wrong one does not, nothing is written", async () => {
    const out: Record<string, unknown> = {};
    const from = recorded().length;
    const n = freshNumber();
    out["no body"] = brief(await post("/api/auth/verify-otp", {}));
    out["no code"] = brief(
      await post("/api/auth/verify-otp", { phoneNumber: n })
    );
    out["no number"] = brief(
      await post("/api/auth/verify-otp", { code: GOOD })
    );
    out["right code"] = brief(
      await post("/api/auth/verify-otp", { phoneNumber: n, code: GOOD })
    );
    out["wrong code"] = brief(
      await post("/api/auth/verify-otp", {
        phoneNumber: freshNumber(),
        code: "111111",
      })
    );
    out["right code, number with spaces"] = brief(
      await post("/api/auth/verify-otp", {
        phoneNumber: "+1 555 558 0900",
        code: GOOD,
      })
    );
    await pin(VERIFY, 1, "answers", out);
    const checks = recorded()
      .slice(from)
      .filter((e) => e.kind === "sms-check")
      .map((e) => /^\+15555580\d{3}$/.test(e.to));
    await pin(VERIFY, 2, "checks recorded", { count: checks.length });
  });

  it("with a userId it needs that account's own session: no token 401, a bad token 403, another account 403", async () => {
    const mine = await make({ label: "pin.otp.mine", type: "recruiter" });
    const other = await make({ label: "pin.otp.other", type: "jobseeker" });
    made.push(mine, other);
    const out: Record<string, unknown> = {};
    const body = (id: string) => ({
      phoneNumber: freshNumber(),
      code: GOOD,
      userId: id,
    });
    out["no token"] = brief(await post("/api/auth/verify-otp", body(mine.id)));
    out["bad token"] = brief(
      await post("/api/auth/verify-otp", body(mine.id), "not-a-token")
    );
    out["another account's id"] = brief(
      await post("/api/auth/verify-otp", body(other.id), await mine.token())
    );
    const checksBefore = countOf("sms-check");
    out["another account's id, checked first or after the code"] = {
      checksAfter: countOf("sms-check") - checksBefore,
    };
    const before = await readAccount(other.id);
    expect(before.phone).toBeFalsy();
    await pin(VERIFY, 3, "userId refusals", out);
    expect((await readAccount(other.id)).phone).toBeFalsy();
  });

  it("with its own userId and the right code the number and phone_verified are stored; a wrong code stores nothing", async () => {
    const out: Record<string, unknown> = {};
    for (const [label, type] of [
      ["admin", "admin"],
      ["recruiter", "recruiter"],
      ["jobseeker", "jobseeker"],
    ] as const) {
      const acc = await make({
        label: `pin.otp.own.${label}`,
        type,
        userMetadata: { phone_verified: false },
      });
      made.push(acc);
      const token = await acc.token();
      const wrong = await post(
        "/api/auth/verify-otp",
        { phoneNumber: freshNumber(), code: "111111", userId: acc.id },
        token
      );
      const afterWrong = await readAccount(acc.id);
      const n = freshNumber();
      const right = await post(
        "/api/auth/verify-otp",
        { phoneNumber: n, code: GOOD, userId: acc.id },
        token
      );
      const stored = await readAccount(acc.id);
      out[label] = {
        wrong: brief(wrong),
        storedAfterWrong: {
          phone: afterWrong.phone ?? null,
          phone_verified: afterWrong.user_metadata.phone_verified,
        },
        right: brief(right),
        stored: {
          phoneIsTheOneChecked: stored.phone === n.slice(1),
          phone_verified: stored.user_metadata.phone_verified,
          phoneNumberInProfile: stored.user_metadata.phoneNumber ?? null,
          twofa_phone: stored.app_metadata.twofa_phone ?? null,
        },
      };
    }
    await pin(VERIFY, 4, "own account", out);
  });

  it("the token answers a refusal the same way everywhere (no-token check of the endpoint with a userId)", async () => {
    await pin(
      VERIFY,
      5,
      "no token and bad token",
      await noTokenAnswers("/api/auth/verify-otp", {
        method: "POST",
        body: {
          phoneNumber: freshNumber(),
          code: GOOD,
          userId: "00000000-0000-4000-8000-000000000001",
        },
      })
    );
  });
});
