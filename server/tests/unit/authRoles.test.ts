// R-10: the role rules the server uses on every request (middleware/auth.ts) and the trusted-role helpers
// (utils/trustedRoles.ts): which roles a user has, what "recruiter" covers, the legacy names, and that the role comes
// from app_metadata and not from the metadata the person can edit. Expected values are written by hand from
// docs/role-access-control.md.
import { describe, expect, it, vi } from "vitest";

// `middleware/auth.ts` exits the process when the Supabase address or key is unset (the unit step runs with no
// environment). Fake local values, set before it is imported.
vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
  process.env.SUPABASE_ANON_KEY = "unit-test-fake-key";
});
import {
  getResolvedUserRoles,
  hasAccessRole,
  hasExactAccessRole,
} from "../../src/middleware/auth.js";
import {
  roleAppMetadata,
  trustedRoleFields,
  withTrustedRoles,
} from "../../src/utils/trustedRoles.js";

const user = (user_type: unknown, user_role?: unknown) =>
  ({ id: "u", user_metadata: { user_type, user_role } }) as any;

const RECRUITER_TYPES = [
  "recruiter",
  "bookkeeper",
  "recruiter_manager",
  "accountant_manager",
  "sales",
  "recruiter_director",
];

describe("getResolvedUserRoles", () => {
  it("a jobseeker is only a jobseeker, whatever roles the metadata lists", () => {
    expect(getResolvedUserRoles(user("jobseeker", ["admin", "sales"]))).toEqual(
      ["jobseeker"]
    );
  });

  it("anything that is not admin or recruiter is a jobseeker (missing, empty, unknown, wrong type)", () => {
    for (const t of [undefined, null, "", "superadmin", "Admin", 7, {}]) {
      expect(getResolvedUserRoles(user(t, ["sales"])), String(t)).toEqual([
        "jobseeker",
      ]);
    }
    expect(getResolvedUserRoles(undefined)).toEqual(["jobseeker"]);
  });

  it("an admin is only an admin, whatever roles the metadata lists (the super admin is an admin)", () => {
    expect(getResolvedUserRoles(user("admin", ["superadmin"]))).toEqual([
      "admin",
    ]);
    expect(getResolvedUserRoles(user("admin", []))).toEqual(["admin"]);
  });

  it("a recruiter with no usable roles is a plain recruiter", () => {
    for (const roles of [
      undefined,
      null,
      [],
      "sales",
      {},
      [7],
      ["janitor"],
      ["superadmin"],
    ]) {
      expect(
        getResolvedUserRoles(user("recruiter", roles)),
        JSON.stringify(roles)
      ).toEqual(["recruiter"]);
    }
  });

  it("a recruiter-type account whose list names admin counts as an admin (only the server writes that list)", () => {
    expect(getResolvedUserRoles(user("recruiter", ["admin"]))).toEqual(["admin"]);
    expect(getResolvedUserRoles(user("recruiter", ["admin", "sales"]))).toEqual(["admin", "sales"]);
  });

  it("a recruiter's roles are read as listed, in the display order, with the old names mapped", () => {
    expect(
      getResolvedUserRoles(user("recruiter", ["sales", "bookkeeper"]))
    ).toEqual(["bookkeeper", "sales"]);
    expect(getResolvedUserRoles(user("recruiter", ["manager"]))).toEqual([
      "recruiter_manager",
    ]);
    expect(getResolvedUserRoles(user("recruiter", ["accountant"]))).toEqual([
      "bookkeeper",
    ]);
    expect(
      getResolvedUserRoles(
        user("recruiter", [
          "recruiter",
          "sales",
          "recruiter_director",
          "recruiter_manager",
          "accountant_manager",
          "bookkeeper",
        ])
      )
    ).toEqual([
      "recruiter_director",
      "recruiter_manager",
      "accountant_manager",
      "bookkeeper",
      "sales",
      "recruiter",
    ]);
  });

  it("a name that is not a role is dropped, a repeated one counted once, and 'jobseeker' on a recruiter is kept", () => {
    expect(
      getResolvedUserRoles(user("recruiter", ["sales", "sales", "janitor", 3]))
    ).toEqual(["sales"]);
    expect(getResolvedUserRoles(user("recruiter", ["jobseeker"]))).toEqual([
      "jobseeker",
    ]);
  });
});

describe("hasAccessRole and hasExactAccessRole", () => {
  it("'recruiter' covers every recruiter-type role, not the admin or a jobseeker", () => {
    for (const r of RECRUITER_TYPES) {
      expect(hasAccessRole(user("recruiter", [r]), "recruiter"), r).toBe(true);
    }
    expect(hasAccessRole(user("admin"), "recruiter")).toBe(false);
    expect(hasAccessRole(user("jobseeker"), "recruiter")).toBe(false);
  });

  it("every other role is matched exactly; 'recruiter' exact means a plain recruiter", () => {
    expect(hasAccessRole(user("recruiter", ["sales"]), "sales")).toBe(true);
    expect(hasAccessRole(user("recruiter", ["sales"]), "bookkeeper")).toBe(
      false
    );
    expect(hasAccessRole(user("admin"), "admin")).toBe(true);
    expect(
      hasAccessRole(user("recruiter", ["recruiter_director"]), "admin")
    ).toBe(false);
    expect(hasExactAccessRole(user("recruiter", ["sales"]), "recruiter")).toBe(
      false
    );
    expect(hasExactAccessRole(user("recruiter", []), "recruiter")).toBe(true);
    expect(hasExactAccessRole(user("recruiter", ["sales"]), "sales")).toBe(
      true
    );
  });

  it("the old names are accepted for the role asked; a name that is no role is never held", () => {
    expect(hasAccessRole(user("recruiter", ["manager"]), "manager")).toBe(true);
    expect(
      hasAccessRole(user("recruiter", ["manager"]), "recruiter_manager")
    ).toBe(true);
    expect(hasAccessRole(user("recruiter", ["accountant"]), "accountant")).toBe(
      true
    );
    for (const r of ["superadmin", "janitor", "", "ADMIN"]) {
      expect(hasAccessRole(user("admin"), r), r).toBe(false);
      expect(hasExactAccessRole(user("admin"), r), r).toBe(false);
    }
  });

  it("no user holds no role", () => {
    expect(hasAccessRole(undefined, "admin")).toBe(false);
    expect(hasAccessRole(undefined, "jobseeker")).toBe(true);
  });
});

describe("trusted roles (app_metadata, never the editable user_metadata)", () => {
  it("app_metadata wins when it names a type; its roles are the list, a non-list is empty", () => {
    expect(
      trustedRoleFields({
        app_metadata: { user_type: "recruiter", user_role: ["sales"] },
        user_metadata: { user_type: "admin", user_role: ["admin"] },
      })
    ).toEqual({ user_type: "recruiter", user_role: ["sales"] });
    expect(
      trustedRoleFields({
        app_metadata: { user_type: "recruiter", user_role: "sales" },
      })
    ).toEqual({ user_type: "recruiter", user_role: [] });
  });

  it("without a type in app_metadata (a database before migration 034) the metadata is read as before", () => {
    expect(
      trustedRoleFields({
        app_metadata: {},
        user_metadata: { user_type: "admin", user_role: ["x"] },
      })
    ).toEqual({ user_type: "admin", user_role: ["x"] });
    expect(trustedRoleFields({})).toEqual({
      user_type: undefined,
      user_role: undefined,
    });
    // a type that is not a string does not count as set
    expect(
      trustedRoleFields({
        app_metadata: { user_type: 5 },
        user_metadata: { user_type: "recruiter" },
      })
    ).toEqual({ user_type: "recruiter", user_role: undefined });
  });

  it("withTrustedRoles replaces the two role fields in user_metadata and keeps the rest", () => {
    const out = withTrustedRoles({
      id: "u",
      app_metadata: { user_type: "jobseeker", user_role: [] },
      user_metadata: { user_type: "admin", user_role: ["admin"], name: "Kept" },
    });
    expect(out.user_metadata).toEqual({
      user_type: "jobseeker",
      user_role: [],
      name: "Kept",
    });
    expect(out.id).toBe("u");
    expect(withTrustedRoles({}).user_metadata).toEqual({
      user_type: undefined,
      user_role: undefined,
    });
  });

  it("roleAppMetadata keeps only strings of a list", () => {
    expect(
      roleAppMetadata("recruiter", ["sales", 3, null, "bookkeeper"])
    ).toEqual({
      user_type: "recruiter",
      user_role: ["sales", "bookkeeper"],
    });
    expect(roleAppMetadata("jobseeker", undefined)).toEqual({
      user_type: "jobseeker",
      user_role: [],
    });
    expect(roleAppMetadata("admin", "sales")).toEqual({
      user_type: "admin",
      user_role: [],
    });
  });
});
