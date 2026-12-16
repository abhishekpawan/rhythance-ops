// API pins for the user reads of /api/users (server/src/routes/user.ts, R-10): `GET /api/users` (list with filters and
// paging) and `GET /api/users/:id`.
//
// Who may call: `authorizeExactRoles(["admin", "recruiter_director"])`, so the admin, the super admin (shown as an
// administrator) and the recruiter director; the other five staff roles and a jobseeker get 403, no token 401. The
// screens: All Users and Recruiter Hierarchy (client/src/constants/accessControl.ts, ALL_USERS_ROLES and
// RECRUITER_HIERARCHY_ROLES).
//
// The list is the whole auth user table, so each case filters down to accounts the seed owns (their addresses are
// fixed) and the count of all accounts is only checked to be a number.
import { describe, expect, it } from "vitest";
import { AUTH_EXTRA, STAFF } from "../seed/ids.mjs";
import { as, matrix, noTokenAnswers, ROLES, type Role } from "./module-helpers";

import { pin } from "./auth-helpers";

const LIST = "api-users-list";
const ONE = "api-users-by-id";
const ALLOWED: Role[] = ["admin", "superadmin", "recruiter_director"];

const list = async (query: string, role: Role = "admin") => {
  const r = await as(role, `/api/users?${query}`);
  return r;
};
/** The page with the whole-table count replaced (other tests may leave an account behind). */
const trimmed = (r: { status: number; json: any }) => {
  const j = r.json;
  if (!j?.pagination) return { status: r.status, answer: j };
  const { total, ...pagination } = j.pagination;
  expect(typeof total).toBe("number");
  return { status: r.status, answer: { ...j, pagination } };
};

describe("GET /api/users", () => {
  it("filters, search and paging on the accounts the seed owns", async () => {
    const out: Record<string, unknown> = {};
    const go = async (name: string, query: string) => {
      out[name] = trimmed(await list(query));
    };
    await go("one account by address part", "emailFilter=recruiter.pinned");
    await go("search in name, email, phone and type", "search=pia");
    await go("search by user type", "search=jobseeker.unconfirmed");
    await go("name filter", "nameFilter=Nora&emailFilter=recruiter.nophone");
    await go(
      "mobile filter",
      "mobileFilter=550162&emailFilter=recruiter.pinned"
    );
    await go(
      "user type: admin",
      "userTypeFilter=admin&emailFilter=admin@example.test"
    );
    await go(
      "user type: recruiter, two pages (page 1)",
      "userTypeFilter=recruiter&emailFilter=recruiter.&limit=2&page=1"
    );
    await go(
      "user type: recruiter, two pages (page 2)",
      "userTypeFilter=recruiter&emailFilter=recruiter.&limit=2&page=2"
    );
    await go(
      "user type: recruiter, past the last page",
      "userTypeFilter=recruiter&emailFilter=recruiter.&limit=2&page=9"
    );
    await go(
      "not verified",
      "emailVerifiedFilter=false&emailFilter=example.test&search=unconfirmed"
    );
    await go(
      "verified",
      "emailVerifiedFilter=true&emailFilter=recruiter.pinned"
    );
    await go(
      "a filter that is neither true nor false",
      "emailVerifiedFilter=maybe&emailFilter=recruiter.pinned"
    );
    await go(
      "role filter",
      "userRoleFilter=recruiter_director&emailFilter=recruiter.director"
    );
    await go(
      "role filter, no match",
      "userRoleFilter=sales&emailFilter=recruiter.director"
    );
    await go(
      "manager filter",
      `managerIdFilter=${AUTH_EXTRA.pinned.managerId}`
    );
    await go(
      "manager filter, no match",
      "managerIdFilter=00000000-0000-4000-8000-0000000000ff"
    );
    await go("limit 0", "emailFilter=recruiter.pinned&limit=0");
    await go(
      "limit that is not a number",
      "emailFilter=recruiter.pinned&limit=abc"
    );
    await go("page 0", "emailFilter=recruiter.pinned&page=0");
    await pin(LIST, 1, "filters and paging", out);
  });

  it("every role: the admin, the super admin and the recruiter director are let in, the others refused", async () => {
    const m = await matrix("/api/users?emailFilter=recruiter.pinned", ALLOWED);
    await pin(LIST, 2, "roles", {
      allowed: m.allowed,
      answerHasTheSameShape: Object.keys(m.answer.answer as object),
      refused: m.refused,
    });
    await pin(LIST, 3, "no token", await noTokenAnswers("/api/users"));
  });

  it("what one account's record holds (the raw user)", async () => {
    const r = await list("emailFilter=recruiter.pinned");
    const u = r.json.users[0];
    await pin(LIST, 4, "one user's fields", {
      keys: Object.keys(u).sort(),
      rawKeys: Object.keys(u.raw).sort(),
      resolvedRoles: u.resolvedRoles,
      roles: u.roles,
    });
  });
});

describe("GET /api/users/:id", () => {
  it("returns one account, 404 for an id nobody has, an error for something that is not an id", async () => {
    const out: Record<string, unknown> = {};
    const go = async (name: string, id: string) => {
      const r = await as("admin", `/api/users/${id}`);
      out[name] = { status: r.status, answer: r.json ?? r.text };
    };
    await go("the pinned recruiter", AUTH_EXTRA.pinned.id);
    await go("the seeded admin", STAFF.admin.id);
    await go("the invited recruiter", AUTH_EXTRA.invited.id);
    await go("an id nobody has", "00000000-0000-4000-8000-0000000000ff");
    await go("not an id", "not-an-id");
    await pin(ONE, 1, "answers", out);
  });

  it("every role: the same three are let in", async () => {
    const m = await matrix(`/api/users/${AUTH_EXTRA.noPhone.id}`, ALLOWED);
    await pin(ONE, 2, "roles", m);
    await pin(
      ONE,
      3,
      "no token",
      await noTokenAnswers(`/api/users/${AUTH_EXTRA.noPhone.id}`)
    );
    expect(ROLES.length).toBe(9);
  });
});
