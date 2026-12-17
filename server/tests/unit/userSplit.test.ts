// The pure parts of the users list route (routes/user.format.ts, moved out of routes/user.ts by R-10s): what one row of
// list_auth_users becomes and the filters of the list. Expected values are worked out by hand from today's answers, the
// odd ones included (marked "odd"). A case that changes here changes behaviour: stop and ask.
import { describe, expect, it, vi } from "vitest";

// `user.format.ts` reaches `middleware/auth.ts`, which exits when the Supabase address or key is unset (CI runs the
// unit step with no environment): fake local values, set before it loads (as in jobseekerSplit.test.ts).
vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
  process.env.SUPABASE_ANON_KEY = "unit-test-fake-key";
});
import {
  applyUserFilters,
  formatAuthUser,
  type ListAuthUser,
  type UserListFilters,
} from "../../src/routes/user.format.js";

const NO_FILTERS: UserListFilters = {
  search: "",
  nameFilter: "",
  emailFilter: "",
  mobileFilter: "",
  userTypeFilter: "",
  emailVerifiedFilter: "",
  userRoleFilter: "",
  managerIdFilter: "",
};

function row(over: Partial<ListAuthUser> & { id: string }): ListAuthUser {
  return {
    email: `${over.id}@example.test`,
    user_metadata: {},
    created_at: "2026-01-01T00:00:00Z",
    last_sign_in_at: null,
    email_confirmed_at: "2026-01-02T00:00:00Z",
    ...over,
  };
}

const ANNA = row({
  id: "anna",
  email: "Anna.Lee@Example.test",
  user_metadata: {
    name: "Anna Lee",
    user_type: "jobseeker",
    phoneNumber: "+14165550101",
  },
});
const BORIS = row({
  id: "boris",
  email: "boris@work.test",
  email_confirmed_at: null,
  user_metadata: {
    name: "Boris Stone",
    user_type: "recruiter",
    user_role: ["bookkeeper"],
    phoneNumber: "+14165550102",
    hierarchy: { manager_id: "mgr-1" },
  },
});
const CARA = row({
  id: "cara",
  email: "cara@work.test",
  user_metadata: { name: "Cara", user_type: "admin" },
});
const DAN = row({
  id: "dan",
  email: "dan@work.test",
  user_metadata: null,
  raw_user_meta_data: { hierarchy: { manager_id: "mgr-2" } },
});
const all = [ANNA, BORIS, CARA, DAN].map(formatAuthUser);
const ids = (users: { id: string }[]) => users.map((u) => u.id);
const filter = (over: Partial<UserListFilters>) =>
  ids(applyUserFilters(all, { ...NO_FILTERS, ...over }));

describe("formatAuthUser", () => {
  it("a jobseeker: the profile fields, resolved role jobseeker, the raw row kept", () => {
    expect(formatAuthUser(ANNA)).toEqual({
      id: "anna",
      email: "Anna.Lee@Example.test",
      name: "Anna Lee",
      userType: "jobseeker",
      phoneNumber: "+14165550101",
      emailVerified: true,
      createdAt: "2026-01-01T00:00:00Z",
      lastSignInAt: null,
      roles: [],
      resolvedRoles: ["jobseeker"],
      raw: ANNA,
    });
  });
  it("an unconfirmed address is not verified; the role list keeps strings only", () => {
    const f = formatAuthUser(
      row({
        id: "x",
        email_confirmed_at: null,
        user_metadata: {
          user_type: "recruiter",
          user_role: ["sales", 5, null],
        },
      })
    );
    expect(f.emailVerified).toBe(false);
    expect(f.roles).toEqual(["sales"]);
  });
  it("odd: a role list that is not an array counts as no roles; a recruiter with none resolves to recruiter", () => {
    const f = formatAuthUser(
      row({
        id: "x",
        user_metadata: { user_type: "recruiter", user_role: "sales" },
      })
    );
    expect(f.roles).toEqual([]);
    expect(f.resolvedRoles).toEqual(["recruiter"]);
  });
  it("odd: no metadata gives empty text fields and resolves to jobseeker (an unknown user type counts as one)", () => {
    const f = formatAuthUser(DAN);
    expect(f.name).toBe("");
    expect(f.userType).toBe("");
    expect(f.phoneNumber).toBe("");
    expect(f.roles).toEqual([]);
    expect(f.resolvedRoles).toEqual(["jobseeker"]);
  });
  it("an admin resolves to admin only", () => {
    expect(formatAuthUser(CARA).resolvedRoles).toEqual(["admin"]);
  });
});

describe("applyUserFilters", () => {
  it("no filter keeps every row in order", () => {
    expect(filter({})).toEqual(["anna", "boris", "cara", "dan"]);
  });
  it("search looks in e-mail, name, phone and user type, ignoring case", () => {
    expect(filter({ search: "ANNA.LEE" })).toEqual(["anna"]);
    expect(filter({ search: "stone" })).toEqual(["boris"]);
    expect(filter({ search: "0102" })).toEqual(["boris"]);
    expect(filter({ search: "admin" })).toEqual(["cara"]);
    expect(filter({ search: "work.test" })).toEqual(["boris", "cara", "dan"]);
  });
  it("odd: a search of spaces only is ignored; a search is trimmed", () => {
    expect(filter({ search: "   " })).toEqual(["anna", "boris", "cara", "dan"]);
    expect(filter({ search: "  boris " })).toEqual(["boris"]);
  });
  it("name, e-mail and mobile filters are contains, ignoring case", () => {
    expect(filter({ nameFilter: "LEE" })).toEqual(["anna"]);
    expect(filter({ emailFilter: "@WORK" })).toEqual(["boris", "cara", "dan"]);
    expect(filter({ mobileFilter: "+1416555010" })).toEqual(["anna", "boris"]);
  });
  it("the user type filter is an exact match", () => {
    expect(filter({ userTypeFilter: "recruiter" })).toEqual(["boris"]);
    expect(filter({ userTypeFilter: "recruit" })).toEqual([]);
  });
  it("e-mail verified: 'true' and 'false' filter, any other value is ignored", () => {
    expect(filter({ emailVerifiedFilter: "true" })).toEqual([
      "anna",
      "cara",
      "dan",
    ]);
    expect(filter({ emailVerifiedFilter: "false" })).toEqual(["boris"]);
    expect(filter({ emailVerifiedFilter: "yes" })).toEqual([
      "anna",
      "boris",
      "cara",
      "dan",
    ]);
  });
  it("the role filter matches a resolved role", () => {
    expect(filter({ userRoleFilter: "jobseeker" })).toEqual(["anna", "dan"]);
    expect(filter({ userRoleFilter: "admin" })).toEqual(["cara"]);
    expect(filter({ userRoleFilter: "bookkeeper" })).toEqual(["boris"]);
  });
  it("the manager filter reads hierarchy.manager_id of the user metadata, or of raw_user_meta_data", () => {
    expect(filter({ managerIdFilter: "mgr-1" })).toEqual(["boris"]);
    expect(filter({ managerIdFilter: "mgr-2" })).toEqual(["dan"]);
    expect(filter({ managerIdFilter: "mgr" })).toEqual([]);
  });
  it("filters combine (all must match)", () => {
    expect(
      filter({ emailFilter: "work", emailVerifiedFilter: "true" })
    ).toEqual(["cara", "dan"]);
  });
});
