// R-10: the pure parts of the two-step login (services/staffTwoFactor.ts), the staff-address rule
// (utils/recruiterEmail.ts) and the sign-in error codes (routes/authSignIn.ts). Which number a code goes to is decided
// here: the pinned one first, then the profile's, never one the caller sends.
import { describe, expect, it, vi } from "vitest";

const settings = vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
  process.env.SUPABASE_ANON_KEY = "unit-test-fake-key";
  return { values: {} as Record<string, string> };
});
vi.mock("../../src/services/portalSettings.js", () => ({
  getPortalSettingSync: (key: string) => settings.values[key] ?? "",
}));
import { isRecruiterEmail } from "../../src/utils/recruiterEmail.js";
import {
  isStaffUser,
  pinnedPhone,
  sessionIdFromToken,
  twoFactorPhone,
} from "../../src/services/staffTwoFactor.js";
import { signInFailure } from "../../src/routes/authSignIn.js";

const account = (
  app: Record<string, unknown> = {},
  meta: Record<string, unknown> = {}
) => ({
  id: "u",
  app_metadata: app,
  user_metadata: meta,
});

describe("isStaffUser", () => {
  it("admin and recruiter accounts by app_metadata; a jobseeker, nothing and an unknown type are not", () => {
    expect(isStaffUser(account({ user_type: "admin" }))).toBe(true);
    expect(isStaffUser(account({ user_type: "recruiter" }))).toBe(true);
    expect(isStaffUser(account({ user_type: "jobseeker" }))).toBe(false);
    expect(isStaffUser(account({ user_type: "superadmin" }))).toBe(false);
    expect(isStaffUser(account())).toBe(false);
  });

  it("the editable metadata cannot make or remove staff while app_metadata names a type", () => {
    expect(
      isStaffUser(account({ user_type: "jobseeker" }, { user_type: "admin" }))
    ).toBe(false);
    expect(
      isStaffUser(
        account({ user_type: "recruiter" }, { user_type: "jobseeker" })
      )
    ).toBe(true);
  });

  it("without a type in app_metadata the metadata decides (a database before migration 034)", () => {
    expect(isStaffUser(account({}, { user_type: "recruiter" }))).toBe(true);
    expect(isStaffUser(account({}, { user_type: "jobseeker" }))).toBe(false);
  });
});

describe("pinnedPhone and twoFactorPhone", () => {
  it("the pinned number is a non-empty string in app_metadata", () => {
    expect(pinnedPhone(account({ twofa_phone: "+15555550161" }))).toBe(
      "+15555550161"
    );
    for (const v of ["", undefined, null, 5, ["+1555"]]) {
      expect(pinnedPhone(account({ twofa_phone: v })), String(v)).toBeNull();
    }
  });

  it("the pinned number wins over the profile's number", () => {
    expect(
      twoFactorPhone(
        account(
          { twofa_phone: "+15555550161" },
          { phoneNumber: "+15555550162" }
        )
      )
    ).toBe("+15555550161");
  });

  it("without a pinned number the profile's is used, spaces removed and a + put in front", () => {
    expect(
      twoFactorPhone(account({}, { phoneNumber: "+1 555 555 0100" }))
    ).toBe("+15555550100");
    expect(twoFactorPhone(account({}, { phoneNumber: "15555550100" }))).toBe(
      "+15555550100"
    );
    expect(
      twoFactorPhone(account({}, { phoneNumber: "  +15555550100  " }))
    ).toBe("+15555550100");
  });

  it("no number anywhere is null: a blank profile number, a number that is not text", () => {
    expect(twoFactorPhone(account())).toBeNull();
    expect(twoFactorPhone(account({}, { phoneNumber: "   " }))).toBeNull();
    expect(
      twoFactorPhone(account({}, { phoneNumber: 15555550100 }))
    ).toBeNull();
    expect(twoFactorPhone(account({ twofa_phone: "" }, {}))).toBeNull();
  });
});

describe("sessionIdFromToken", () => {
  const token = (payload: unknown) =>
    `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`;

  it("reads session_id from the payload", () => {
    expect(sessionIdFromToken(token({ session_id: "abc-123" }))).toBe(
      "abc-123"
    );
  });

  it("anything else is null: no id, an id that is not text, not a token, a broken payload", () => {
    expect(sessionIdFromToken(token({}))).toBeNull();
    expect(sessionIdFromToken(token({ session_id: 7 }))).toBeNull();
    expect(sessionIdFromToken("")).toBeNull();
    expect(sessionIdFromToken("not-a-token")).toBeNull();
    expect(sessionIdFromToken("a.%%%.c")).toBeNull();
  });
});

describe("isRecruiterEmail (the portal's staff address list)", () => {
  const set = (contains: string, excluded = "") => {
    settings.values = {
      "access.staffEmailContains": contains,
      "access.staffEmailExcluded": excluded,
    };
  };

  it("an empty list recognises nobody", () => {
    set("");
    expect(isRecruiterEmail("anyone@company.com")).toBe(false);
  });

  it("an entry matches anywhere in the address, case and spaces ignored", () => {
    set("@company.com, @other");
    expect(isRecruiterEmail("amy@company.com")).toBe(true);
    expect(isRecruiterEmail("  AMY@Company.COM ")).toBe(true);
    expect(isRecruiterEmail("amy@other.org")).toBe(true);
    expect(isRecruiterEmail("amy@gmail.com")).toBe(false);
  });

  it("an entry with no $ also matches a longer domain that merely contains it", () => {
    set("@company.com");
    expect(isRecruiterEmail("eve@company.com.evil.test")).toBe(true);
    expect(isRecruiterEmail("eve@company.community")).toBe(true);
  });

  it("an entry ending with $ must match the end of the address", () => {
    set("@company.com$");
    expect(isRecruiterEmail("amy@company.com")).toBe(true);
    expect(isRecruiterEmail("eve@company.com.evil.test")).toBe(false);
    expect(isRecruiterEmail("eve@company.community")).toBe(false);
  });

  it("the excluded list wins and is an exact address, case ignored", () => {
    set("@company.com", "Intern@company.com");
    expect(isRecruiterEmail("intern@company.com")).toBe(false);
    expect(isRecruiterEmail("intern2@company.com")).toBe(true);
  });

  it("an address that is not text is not staff", () => {
    set("@company.com");
    expect(isRecruiterEmail(undefined as any)).toBe(false);
    expect(isRecruiterEmail(null as any)).toBe(false);
  });
});

describe("signInFailure", () => {
  it("maps the auth service's error codes to ours and keeps its text", () => {
    expect(
      signInFailure({ code: "invalid_credentials", message: "m" })
    ).toEqual({ error: "m", code: "INVALID_CREDENTIALS" });
    expect(
      signInFailure({ code: "over_request_rate_limit", message: "m" })
    ).toEqual({ error: "m", code: "TOO_MANY_ATTEMPTS" });
    expect(
      signInFailure({ code: "over_email_send_rate_limit", message: "m" })
    ).toEqual({ error: "m", code: "TOO_MANY_ATTEMPTS" });
    expect(signInFailure({ code: "user_banned", message: "m" })).toEqual({
      error: "m",
      code: "ACCOUNT_DISABLED",
    });
    expect(signInFailure({ code: "anything_else", message: "m" })).toEqual({
      error: "m",
      code: "SIGN_IN_FAILED",
    });
    expect(signInFailure({ message: "m" })).toEqual({
      error: "m",
      code: "SIGN_IN_FAILED",
    });
  });
});
