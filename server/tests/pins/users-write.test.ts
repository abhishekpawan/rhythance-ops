// API pins for the user writes of /api/users (server/src/routes/user.ts, R-10): `PATCH /:id/manager`,
// `PATCH /:id/roles`, `POST /invite-recruiter` and `POST /resend-invitation`.
//
// Who may call, worked out from the routes (not from the answers):
//   * manager: `authorizeExactRoles(["admin", "recruiter_director"])`: the admin, the super admin and the recruiter
//     director; the other five staff roles and a jobseeker get 403 from the middleware.
//   * roles: `isAdminOrRecruiter` (every staff role gets in, a jobseeker gets 403) and then the handler itself checks
//     admin or recruiter director (the other five staff roles get a second, differently worded 403).
//   * invite-recruiter, resend-invitation: `authorizeRoles(["admin"])`: the admin and the super admin.
//
// Every change is made on accounts this file creates (fixed addresses) and removed at the end; the seeded accounts are
// only ever refused. The local auth service has no mail server (an invitation that needs one answers with its error,
// which is pinned); SendGrid is a recorder.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STAFF } from "../seed/ids.mjs";
import { server } from "../support/api";
import {
  as,
  noTokenAnswers,
  ROLES,
  STAFF_ROLES,
  type Role,
} from "./module-helpers";
import {
  pin,
  findByEmail,
  make,
  newLines,
  outboundLines,
  readAccount,
  remove,
  removeByEmail,
  type Made,
} from "./auth-helpers";

const MANAGER = "api-users-manager";
const ROLESDIR = "api-users-roles";
const INVITE = "api-users-invite";
const RESEND = "api-users-resend-invitation";

const MANAGER_ROLES: Role[] = ["admin", "superadmin", "recruiter_director"];
const INVITED = [
  "pin.invite.new@example.test",
  "pin.invite.again@example.test",
  ...ROLES.map((role) => `pin.invite.${role}@example.test`),
];

const made: Made[] = [];
const mk = async (...a: Parameters<typeof make>) => {
  const m = await make(...a);
  made.push(m);
  return m;
};
beforeAll(async () => {
  await removeByEmail(...INVITED);
});
afterAll(async () => {
  await remove(...made);
  await removeByEmail(...INVITED);
});

const patch = (role: Role, path: string, body: unknown) =>
  as(role, path, { method: "PATCH", body });
const brief = (r: { status: number; json: any; text: string }) => ({
  status: r.status,
  answer: r.json ?? r.text,
});
/** What a test needs of a stored account: the metadata a role decision reads. */
const state = async (id: string) => {
  const a = await readAccount(id);
  return {
    user_type: a.app_metadata?.user_type ?? null,
    app_roles: a.app_metadata?.user_role ?? null,
    meta_type: a.user_metadata?.user_type ?? null,
    meta_roles: a.user_metadata?.user_role ?? null,
    manager_id: a.user_metadata?.hierarchy?.manager_id ?? null,
  };
};

describe("PATCH /api/users/:id/manager", () => {
  it("sets, changes and removes a manager; the checks (self, unknown, jobseeker, loop)", async () => {
    const a = await mk({
      label: "pin.mgr.a",
      type: "recruiter",
      userMetadata: { hierarchy: { org_id: "o1", level: 2 } },
    });
    const b = await mk({ label: "pin.mgr.b", type: "recruiter" });
    const c = await mk({ label: "pin.mgr.c", type: "recruiter" });
    const js = await mk({ label: "pin.mgr.js", type: "jobseeker" });
    const ad = await mk({ label: "pin.mgr.admin", type: "admin" });
    const out: Record<string, unknown> = {};
    const go = async (
      name: string,
      id: string,
      managerId: unknown,
      role: Role = "admin"
    ) => {
      const r = await patch(role, `/api/users/${id}/manager`, { managerId });
      out[name] = { ...brief(r), a: await state(a.id) };
    };
    await go("a manager that is a recruiter", a.id, b.id);
    await go("their own manager", a.id, a.id);
    await go(
      "a manager that does not exist",
      a.id,
      "00000000-0000-4000-8000-0000000000ff"
    );
    await go("a manager that is a jobseeker", a.id, js.id);
    await go("b under a, which is already under b: a loop", b.id, a.id);
    await go("the same manager again", a.id, b.id);
    await go("c under b", c.id, b.id);
    await go("a moves under c (c is under b): no loop", a.id, c.id);
    await go(
      "b under a, a under c, c under b: a loop through three",
      b.id,
      a.id
    );
    await go("an admin as manager", c.id, ad.id);
    await go("remove with null", a.id, null);
    await go("remove with an empty string", b.id, "");
    await go("no managerId in the body", b.id, undefined);
    out["a jobseeker as the person managed"] = brief(
      await patch("admin", `/api/users/${js.id}/manager`, { managerId: b.id })
    );
    out["an admin as the person managed"] = brief(
      await patch("admin", `/api/users/${ad.id}/manager`, { managerId: b.id })
    );
    out["an id nobody has"] = brief(
      await patch(
        "admin",
        "/api/users/00000000-0000-4000-8000-0000000000ff/manager",
        { managerId: b.id }
      )
    );
    out["state of the managed jobseeker and admin"] = [
      await state(js.id),
      await state(ad.id),
    ];
    await pin(MANAGER, 1, "steps", out);
  });

  it("the recruiter director may do the same; every other role is refused and nothing changes", async () => {
    const t = await mk({ label: "pin.mgr.target", type: "recruiter" });
    const boss = await mk({ label: "pin.mgr.boss", type: "recruiter" });
    const out: Record<string, unknown> = {};
    for (const role of ROLES) {
      const r = await patch(role, `/api/users/${t.id}/manager`, {
        managerId: boss.id,
      });
      out[role] = {
        ...brief(r),
        managerAfter:
          (await state(t.id)).manager_id === boss.id ? "set" : "unchanged",
      };
      // put it back so the next role starts from the same state
      if (r.status === 200)
        await patch("admin", `/api/users/${t.id}/manager`, { managerId: null });
    }
    await pin(MANAGER, 2, "every role", out);
    for (const role of ROLES) {
      expect((out[role] as any).status === 200, role).toBe(
        MANAGER_ROLES.includes(role)
      );
    }
    await pin(
      MANAGER,
      3,
      "no token",
      await noTokenAnswers(`/api/users/${t.id}/manager`, {
        method: "PATCH",
        body: { managerId: null },
      })
    );
  });
});

describe("PATCH /api/users/:id/roles", () => {
  it("sets roles on a recruiter account: accepted values, legacy names, refused values, what is stored", async () => {
    const t = await mk({ label: "pin.roles.t", type: "recruiter" });
    const out: Record<string, unknown> = {};
    const go = async (name: string, roles: unknown, role: Role = "admin") => {
      const r = await patch(role, `/api/users/${t.id}/roles`, { roles });
      out[name] = { ...brief(r), stored: await state(t.id) };
    };
    await go("one role", ["sales"]);
    await go("two roles", ["bookkeeper", "accountant_manager"]);
    await go("the old names", ["manager", "accountant"]);
    await go("spaces around a name and a repeated one", [" sales ", "sales"]);
    await go(
      "an empty list (the account then counts as a plain recruiter)",
      []
    );
    await go("admin is not assignable", ["admin"]);
    await go("recruiter_director is assignable", ["recruiter_director"]);
    await go("superadmin is not assignable", ["superadmin"]);
    await go("jobseeker is not assignable", ["jobseeker"]);
    await go("a name that does not exist", ["janitor"]);
    await go("a good one and a bad one: nothing changes", ["sales", "janitor"]);
    await go("not an array", "sales");
    await go("a list with a number in it (dropped)", ["sales", 7]);
    await go("no roles in the body", undefined);
    await pin(ROLESDIR, 1, "steps", out);
  });

  it("who may change whose roles: admin and super admin accounts, a jobseeker, an unknown id", async () => {
    const js = await mk({ label: "pin.roles.js", type: "jobseeker" });
    const ad = await mk({ label: "pin.roles.admin", type: "admin" });
    const out: Record<string, unknown> = {};
    out["a jobseeker's roles"] = {
      ...brief(
        await patch("admin", `/api/users/${js.id}/roles`, { roles: ["sales"] })
      ),
      stored: await state(js.id),
    };
    out["an admin's roles"] = {
      ...brief(
        await patch("admin", `/api/users/${ad.id}/roles`, { roles: ["sales"] })
      ),
      stored: await state(ad.id),
    };
    out["the seeded super admin's roles"] = brief(
      await patch("admin", `/api/users/${STAFF.superadmin.id}/roles`, {
        roles: ["sales"],
      })
    );
    out["an id nobody has"] = brief(
      await patch(
        "admin",
        "/api/users/00000000-0000-4000-8000-0000000000ff/roles",
        { roles: ["sales"] }
      )
    );
    await pin(ROLESDIR, 2, "other targets", out);
  });

  it("every role tries to change another recruiter's roles; the admin and the director are the only ones let in", async () => {
    const t = await mk({ label: "pin.roles.every", type: "recruiter" });
    const out: Record<string, unknown> = {};
    for (const role of ROLES) {
      const r = await patch(role, `/api/users/${t.id}/roles`, {
        roles: ["sales"],
      });
      const s = await state(t.id);
      out[role] = { ...brief(r), changed: s.meta_roles?.[0] === "sales" };
      await patch("admin", `/api/users/${t.id}/roles`, {
        roles: ["recruiter"],
      });
    }
    await pin(ROLESDIR, 3, "every role", out);
    await pin(
      ROLESDIR,
      4,
      "no token",
      await noTokenAnswers(`/api/users/${t.id}/roles`, {
        method: "PATCH",
        body: { roles: [] },
      })
    );
  });

  it("who may make whom a recruiter director or take it away: a recruiter director on themselves, on another director", async () => {
    const dir = await mk({
      label: "pin.roles.dir1",
      type: "recruiter",
      roles: ["recruiter_director"],
    });
    const dir2 = await mk({
      label: "pin.roles.dir2",
      type: "recruiter",
      roles: ["recruiter_director"],
    });
    const plain = await mk({
      label: "pin.roles.plain",
      type: "recruiter",
      roles: ["recruiter"],
    });
    const call = async (who: Made, target: Made, roles: string[]) => {
      const r = await server(`/api/users/${target.id}/roles`, {
        method: "PATCH",
        token: await who.token(),
        body: { roles },
      });
      return { ...brief(r), target: await state(target.id) };
    };
    const out: Record<string, unknown> = {};
    out["a plain recruiter raises their own role"] = await call(plain, plain, [
      "recruiter_director",
    ]);
    out["a plain recruiter makes another a director"] = await call(
      plain,
      dir2,
      ["recruiter"]
    );
    out["a director makes a plain recruiter a director"] = await call(
      dir,
      plain,
      ["recruiter_director"]
    );
    out["a director takes another director's role away"] = await call(
      dir,
      dir2,
      ["recruiter"]
    );
    out["a director changes their own roles"] = await call(dir, dir, ["sales"]);
    await pin(ROLESDIR, 5, "directors", out);
  });
});

describe("POST /api/users/invite-recruiter", () => {
  it("the admin and the super admin invite; every other role is refused and no account is made", async () => {
    const out: Record<string, unknown> = {};
    const outboundBefore = outboundLines().length;
    for (const role of ROLES) {
      const email = `pin.invite.${role}@example.test`;
      const r = await as(role, "/api/users/invite-recruiter", {
        method: "POST",
        body: { email, name: `Invited ${role}` },
      });
      const u = await findByEmail(email);
      out[role] = {
        ...brief(r),
        accountMade: !!u,
        ...(u
          ? {
              stored: {
                email_confirmed: !!u.email_confirmed_at,
                user_metadata: u.user_metadata,
                app_metadata: u.app_metadata,
              },
            }
          : {}),
      };
    }
    await pin(INVITE, 1, "every role", out);
    expect(outboundLines().length).toBe(outboundBefore);
    await pin(
      INVITE,
      2,
      "no token",
      await noTokenAnswers("/api/users/invite-recruiter", {
        method: "POST",
        body: { email: INVITED[0], name: "x" },
      })
    );
  });

  it("the checks: no email, no name, an address that has an account (the check is case-sensitive)", async () => {
    const out: Record<string, unknown> = {};
    const go = async (name: string, body: unknown) => {
      out[name] = brief(
        await as("admin", "/api/users/invite-recruiter", {
          method: "POST",
          body,
        })
      );
    };
    await go("no body", {});
    await go("no name", { email: INVITED[0] });
    await go("no email", { name: "x" });
    await go("an address that has an account", {
      email: "recruiter@example.test",
      name: "Again",
    });
    await go("the same address in capitals", {
      email: "RECRUITER@example.test",
      name: "Again",
    });
    await go("a body that names a role and a type", {
      email: INVITED[1],
      name: "Pin Again",
      user_type: "admin",
      user_role: ["admin"],
      roles: ["admin"],
    });
    const u = await findByEmail(INVITED[1]);
    out["stored for the last one"] = u
      ? { user_metadata: u.user_metadata, app_metadata: u.app_metadata }
      : null;
    await pin(INVITE, 3, "checks", out);
  });
});

describe("POST /api/users/resend-invitation", () => {
  it("who may call it: the admin and the super admin only", async () => {
    const t = await mk({
      label: "pin.resend.t",
      type: "recruiter",
      confirmed: true,
      userMetadata: { onboarding_complete: false },
    });
    const out: Record<string, unknown> = {};
    for (const role of ROLES) {
      const from = outboundLines().length;
      const r = await as(role, "/api/users/resend-invitation", {
        method: "POST",
        body: { userId: t.id },
      });
      out[role] = {
        ...brief(r),
        mails: newLines(from).map((l) => ({
          kind: l.kind,
          to: l.to,
          subject: l.subject,
        })),
      };
    }
    await pin(RESEND, 1, "every role", out);
    expect(STAFF_ROLES.length).toBe(8);
    await pin(
      RESEND,
      2,
      "no token",
      await noTokenAnswers("/api/users/resend-invitation", {
        method: "POST",
        body: { userId: t.id },
      })
    );
  });

  it("the cases: no id, an id nobody has, onboarding done, no name, an unconfirmed account (the auth service sends)", async () => {
    const done = await mk({
      label: "pin.resend.done",
      type: "recruiter",
      userMetadata: { onboarding_complete: true },
    });
    const nameless = await mk({
      label: "pin.resend.noname",
      type: "recruiter",
      userMetadata: { name: "" },
    });
    const unconfirmed = await mk({
      label: "pin.resend.unconfirmed",
      type: "recruiter",
      confirmed: false,
      userMetadata: { onboarding_complete: false },
    });
    const out: Record<string, unknown> = {};
    const go = async (name: string, body: unknown) => {
      const from = outboundLines().length;
      const r = await as("admin", "/api/users/resend-invitation", {
        method: "POST",
        body,
      });
      out[name] = {
        ...brief(r),
        mails: newLines(from).map((l) => ({
          kind: l.kind,
          to: l.to,
          subject: l.subject,
        })),
      };
    };
    await go("no id", {});
    await go("an id nobody has", {
      userId: "00000000-0000-4000-8000-0000000000ff",
    });
    await go("onboarding already done", { userId: done.id });
    await go("a seeded invited recruiter (not confirmed)", {
      userId: "00000000-0000-4000-8000-000000000064",
    });
    await go("an unconfirmed account made here", { userId: unconfirmed.id });
    await go("an account with no name", { userId: nameless.id });
    await pin(RESEND, 3, "cases", out);
  });
});
