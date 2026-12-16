// R-10: the role rules of the client (client/src/lib/auth.ts): which roles a signed-in user has, what "recruiter"
// covers, the legacy names, and the reading of a raw user the All Users screen gets from the server. The same rules
// as the server's (tests/unit/authRoles.test.ts) with the same answers; the client reads `user_metadata`, which the
// server writes next to the trusted `app_metadata`.
import { describe, expect, it, vi } from "vitest";

// The module opens a Supabase client and imports the API layer when it loads: neither is used by the functions below.
vi.mock("../../../client/src/lib/supabaseClient", () => ({ supabase: {} }));
vi.mock("../../../client/src/services/api/auth", () => ({
  complete2FAAPI: vi.fn(),
  registerUserAPI: vi.fn(),
  resendVerificationEmailAPI: vi.fn(),
  updatePasswordAPI: vi.fn(),
  validateCredentialsAPI: vi.fn(),
}));
import {
  getResolvedUserRoles,
  getResolvedUserRolesFromRaw,
  getUserRoles,
  getUserRolesFromRaw,
  getUserType,
  hasAccessRole,
  hasAnyExactAccessRole,
  hasExactAccessRole,
  hasJobseekerProfile,
  hasUserRole,
  isAdmin,
  isJobSeeker,
  isRecruiter,
  isSuperAdmin,
} from "../../../client/src/lib/auth";

const user = (user_type?: unknown, user_role?: unknown, extra: object = {}) =>
  ({ id: "u", user_metadata: { user_type, user_role, ...extra } }) as any;

describe("getUserType", () => {
  it("admin and recruiter are kept; anything else, and no user, is a jobseeker", () => {
    expect(getUserType(user("admin"))).toBe("admin");
    expect(getUserType(user("recruiter"))).toBe("recruiter");
    for (const t of [
      undefined,
      null,
      "",
      "jobseeker",
      "superadmin",
      "Admin",
      7,
    ]) {
      expect(getUserType(user(t)), String(t)).toBe("jobseeker");
    }
    expect(getUserType(null)).toBe("jobseeker");
    expect(getUserType({ id: "u" } as any)).toBe("jobseeker");
  });
});

describe("getUserRoles and hasUserRole", () => {
  it("the strings of the list, the old names mapped, other values dropped", () => {
    expect(
      getUserRoles(
        user("recruiter", ["sales", 3, null, "manager", "accountant", "x"])
      )
    ).toEqual(["sales", "recruiter_manager", "bookkeeper", "x"]);
    expect(getUserRoles(user("recruiter", "sales"))).toEqual([]);
    expect(getUserRoles(user("recruiter"))).toEqual([]);
    expect(getUserRoles(null)).toEqual([]);
  });

  it("hasUserRole looks in that list as written (superadmin is only a list entry)", () => {
    expect(hasUserRole(user("admin", ["superadmin"]), "superadmin")).toBe(true);
    expect(hasUserRole(user("admin", []), "superadmin")).toBe(false);
    expect(
      hasUserRole(user("recruiter", ["manager"]), "recruiter_manager")
    ).toBe(true);
    expect(hasUserRole(user("recruiter", ["manager"]), "manager")).toBe(false);
  });

  it("isSuperAdmin needs the entry; an admin without it is not one, and nobody else is", () => {
    expect(isSuperAdmin(user("admin", ["superadmin"]))).toBe(true);
    expect(isSuperAdmin(user("admin", []))).toBe(false);
    expect(isSuperAdmin(user("recruiter", ["superadmin"]))).toBe(true);
    expect(isSuperAdmin(null)).toBe(false);
  });
});

describe("getResolvedUserRoles", () => {
  it("a jobseeker is a jobseeker, an admin an admin, whatever the list says", () => {
    expect(getResolvedUserRoles(user("jobseeker", ["admin", "sales"]))).toEqual(
      ["jobseeker"]
    );
    expect(getResolvedUserRoles(user(undefined, ["admin"]))).toEqual([
      "jobseeker",
    ]);
    expect(getResolvedUserRoles(user("admin", ["sales"]))).toEqual(["admin"]);
    expect(getResolvedUserRoles(null)).toEqual(["jobseeker"]);
  });

  it("a recruiter with nothing usable is a plain recruiter; the roles are listed in the display order", () => {
    for (const roles of [
      undefined,
      [],
      ["janitor"],
      ["superadmin"],
      [7],
      "sales",
    ]) {
      expect(
        getResolvedUserRoles(user("recruiter", roles)),
        JSON.stringify(roles)
      ).toEqual(["recruiter"]);
    }
    expect(
      getResolvedUserRoles(user("recruiter", ["sales", "bookkeeper"]))
    ).toEqual(["bookkeeper", "sales"]);
    expect(
      getResolvedUserRoles(user("recruiter", ["manager", "accountant"]))
    ).toEqual(["recruiter_manager", "bookkeeper"]);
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

  it("a list that names admin or jobseeker is read as written, like the server", () => {
    expect(getResolvedUserRoles(user("recruiter", ["admin"]))).toEqual([
      "admin",
    ]);
    expect(getResolvedUserRoles(user("recruiter", ["jobseeker"]))).toEqual([
      "jobseeker",
    ]);
  });
});

describe("hasAccessRole, hasExactAccessRole, hasAnyExactAccessRole", () => {
  const RECRUITER_TYPES = [
    "recruiter",
    "bookkeeper",
    "recruiter_manager",
    "accountant_manager",
    "sales",
    "recruiter_director",
  ];

  it("'recruiter' covers every recruiter-type role, not the admin or a jobseeker", () => {
    for (const r of RECRUITER_TYPES) {
      expect(hasAccessRole(user("recruiter", [r]), "recruiter"), r).toBe(true);
    }
    expect(hasAccessRole(user("admin"), "recruiter")).toBe(false);
    expect(hasAccessRole(user("jobseeker"), "recruiter")).toBe(false);
    expect(hasAccessRole(null, "recruiter")).toBe(false);
  });

  it("every other role matches exactly; the exact check on 'recruiter' means a plain recruiter", () => {
    expect(hasAccessRole(user("recruiter", ["sales"]), "sales")).toBe(true);
    expect(hasAccessRole(user("recruiter", ["sales"]), "bookkeeper")).toBe(
      false
    );
    expect(
      hasAccessRole(user("recruiter", ["recruiter_director"]), "admin")
    ).toBe(false);
    expect(hasExactAccessRole(user("recruiter", ["sales"]), "recruiter")).toBe(
      false
    );
    expect(hasExactAccessRole(user("recruiter", []), "recruiter")).toBe(true);
    expect(hasExactAccessRole(user("admin"), "admin")).toBe(true);
    expect(
      hasAnyExactAccessRole(user("recruiter", ["sales"]), [
        "admin",
        "recruiter_director",
      ])
    ).toBe(false);
    expect(
      hasAnyExactAccessRole(user("recruiter", ["recruiter_director"]), [
        "admin",
        "recruiter_director",
      ])
    ).toBe(true);
    expect(hasAnyExactAccessRole(user("admin"), [])).toBe(false);
  });

  it("isAdmin, isRecruiter and isJobSeeker follow the same rules", () => {
    expect(isAdmin(user("admin"))).toBe(true);
    expect(isAdmin(user("recruiter", ["admin"]))).toBe(true);
    expect(isAdmin(user("recruiter"))).toBe(false);
    expect(isRecruiter(user("recruiter", ["sales"]))).toBe(true);
    expect(isRecruiter(user("admin"))).toBe(false);
    expect(isJobSeeker(user("jobseeker"))).toBe(true);
    expect(isJobSeeker(null)).toBe(true);
    expect(isJobSeeker(user("recruiter"))).toBe(false);
  });
});

describe("a raw user from the server (All Users and Recruiter Hierarchy)", () => {
  const raw = (user_metadata: unknown, key = "user_metadata") => ({
    [key]: user_metadata,
  });

  it("the roles are read from user_metadata, or from raw_user_meta_data when that is all there is", () => {
    expect(
      getUserRolesFromRaw(raw({ user_role: ["sales", "manager", 5] }))
    ).toEqual(["sales", "recruiter_manager"]);
    expect(
      getUserRolesFromRaw(raw({ user_role: ["sales"] }, "raw_user_meta_data"))
    ).toEqual(["sales"]);
    expect(
      getUserRolesFromRaw({
        user_metadata: { user_role: ["sales"] },
        raw_user_meta_data: { user_role: ["admin"] },
      })
    ).toEqual(["sales"]);
  });

  it("anything that is not a user with metadata and a list gives nothing", () => {
    for (const v of [
      null,
      undefined,
      "x",
      5,
      {},
      raw(null),
      raw("x"),
      raw({}),
      raw({ user_role: "sales" }),
    ]) {
      expect(getUserRolesFromRaw(v), JSON.stringify(v)).toEqual([]);
    }
  });

  it("resolved roles: admin and recruiter types by the stored type, everything else a jobseeker; no metadata, no roles", () => {
    expect(
      getResolvedUserRolesFromRaw(
        raw({ user_type: "admin", user_role: ["sales"] })
      )
    ).toEqual(["admin"]);
    expect(
      getResolvedUserRolesFromRaw(
        raw({ user_type: "recruiter", user_role: ["sales"] })
      )
    ).toEqual(["sales"]);
    expect(
      getResolvedUserRolesFromRaw(raw({ user_type: "recruiter" }))
    ).toEqual(["recruiter"]);
    expect(
      getResolvedUserRolesFromRaw(
        raw({ user_type: "jobseeker", user_role: ["sales"] })
      )
    ).toEqual(["jobseeker"]);
    expect(getResolvedUserRolesFromRaw(raw({}, "raw_user_meta_data"))).toEqual([
      "jobseeker",
    ]);
    expect(
      getResolvedUserRolesFromRaw(
        raw({ user_type: "recruiter" }, "raw_user_meta_data")
      )
    ).toEqual(["recruiter"]);
    for (const v of [null, undefined, "x", {}, raw(null)]) {
      expect(getResolvedUserRolesFromRaw(v), JSON.stringify(v)).toEqual([]);
    }
  });
});

describe("hasJobseekerProfile", () => {
  it("is the stored flag as it is: true, false, or nothing at all", () => {
    expect(
      hasJobseekerProfile(user("jobseeker", [], { hasProfile: true }))
    ).toBe(true);
    expect(
      hasJobseekerProfile(user("jobseeker", [], { hasProfile: false }))
    ).toBe(false);
    expect(hasJobseekerProfile(user("jobseeker"))).toBeUndefined();
    expect(hasJobseekerProfile(null)).toBe(false);
  });
});
