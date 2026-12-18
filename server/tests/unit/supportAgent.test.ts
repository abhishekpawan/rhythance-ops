// Who is a support agent (services/support.permissions.ts): a superadmin, or a staff account whose own email is in the
// portal setting access.supportAgentEmails. A jobseeker is never an agent, whatever the list holds.
import { describe, expect, it, vi } from "vitest";

const settings = vi.hoisted(() => ({ values: {} as Record<string, string> }));
vi.mock("../../src/services/portalSettings.js", () => ({
  getPortalSettingSync: (key: string) => settings.values[key] ?? "",
}));
import {
  isSupportAgent,
  isSupportSharedViewer,
  patchableTicketFields,
} from "../../src/services/support.permissions.js";

type User = Express.Request["user"];
const user = (
  email: string,
  user_type: string,
  user_role: unknown = []
): User =>
  ({
    id: "u1",
    email,
    user_metadata: { user_type, user_role },
  }) as unknown as User;

describe("isSupportAgent", () => {
  it("a superadmin is an agent with an empty list", () => {
    settings.values = {};
    expect(
      isSupportAgent(user("boss@example.com", "admin", ["admin", "superadmin"]))
    ).toBe(true);
    expect(
      isSupportAgent(user("boss@example.com", "admin", "superadmin"))
    ).toBe(true);
  });

  it("a listed staff email is an agent, case and spaces ignored", () => {
    settings.values = {
      "access.supportAgentEmails": " Sid@Example.com , other@example.com",
    };
    expect(isSupportAgent(user("sid@example.com", "admin"))).toBe(true);
    expect(isSupportAgent(user("SID@example.com ", "recruiter"))).toBe(true);
    expect(patchableTicketFields(user("sid@example.com", "admin"))).toContain(
      "status"
    );
    expect(isSupportSharedViewer(user("sid@example.com", "recruiter"))).toBe(
      true
    );
  });

  it("only exact emails match, not part of one", () => {
    settings.values = { "access.supportAgentEmails": "sid@example.com" };
    expect(isSupportAgent(user("xsid@example.com", "admin"))).toBe(false);
    expect(isSupportAgent(user("sid@example.co", "admin"))).toBe(false);
  });

  it("a jobseeker or an account with no type is never an agent by email", () => {
    settings.values = { "access.supportAgentEmails": "sid@example.com" };
    expect(isSupportAgent(user("sid@example.com", "jobseeker"))).toBe(false);
    expect(isSupportAgent(user("sid@example.com", ""))).toBe(false);
  });

  it("an unlisted staff account is not an agent", () => {
    settings.values = { "access.supportAgentEmails": "sid@example.com" };
    expect(isSupportAgent(user("aman@example.com", "admin", ["admin"]))).toBe(
      false
    );
    expect(isSupportAgent(undefined)).toBe(false);
  });
});
