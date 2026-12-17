// Creates the synthetic accounts through the local auth API. The role is written to app_metadata.
import {
  AUTH_EXTRA,
  JOBSEEKERS,
  PASSWORD,
  SIGNUP_JOBSEEKER,
  STAFF,
} from "./ids.mjs";

async function authFetch(stack, path, { key, method = "POST", body }) {
  const res = await fetch(`${stack.apiUrl}/auth/v1${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

function adminBody(account, userType, userRole, extra = {}, appExtra = {}) {
  return {
    id: account.id,
    email: account.email,
    password: PASSWORD,
    email_confirm: true,
    phone: undefined,
    app_metadata: { user_type: userType, user_role: userRole, ...appExtra },
    // what the portal screens read; the server writes the same values to both
    user_metadata: {
      name: account.name,
      phoneNumber: account.mobile,
      user_type: userType,
      user_role: userRole,
      ...extra,
    },
  };
}

export async function createUsers(stack) {
  for (const account of Object.values(STAFF)) {
    const r = await authFetch(stack, "/admin/users", {
      key: stack.serviceKey,
      // Every staff account has its phone-code number pinned in app_metadata, as the live databases have it since
      // migration 035: a staff account with no pinned number cannot finish the phone-code sign-in (inbox 169)
      body: adminBody(
        { ...account, mobile: "+15555550100" },
        account.userType,
        account.userRole,
        {},
        { twofa_phone: "+15555550100" }
      ),
    });
    if (r.status >= 300)
      throw new Error(
        `creating ${account.email} failed: ${r.status} ${JSON.stringify(r.json)}`
      );
  }
  for (const account of Object.values(JOBSEEKERS)) {
    const r = await authFetch(stack, "/admin/users", {
      key: stack.serviceKey,
      // each has a profile in the data file; the server sets hasProfile when it makes a profile (the live databases
      // have no trigger for it, migration 043), so the seed sets it here
      body: adminBody(account, "jobseeker", [], { hasProfile: true }),
    });
    if (r.status >= 300)
      throw new Error(
        `creating ${account.email} failed: ${r.status} ${JSON.stringify(r.json)}`
      );
  }
  // R-10: staff with a pinned number and with none, an unconfirmed jobseeker, an invited recruiter
  const { pinned, noPhone, unconfirmed, invited } = AUTH_EXTRA;
  const recruiterMeta = (name, extra = {}) => ({
    name,
    user_type: "recruiter",
    user_role: ["recruiter"],
    ...extra,
  });
  const extras = [
    {
      id: pinned.id,
      email: pinned.email,
      email_confirm: true,
      app_metadata: {
        user_type: "recruiter",
        user_role: ["recruiter"],
        twofa_phone: pinned.pinnedPhone,
      },
      user_metadata: recruiterMeta(pinned.name, {
        phoneNumber: pinned.profilePhone,
        hierarchy: { manager_id: pinned.managerId },
      }),
    },
    {
      id: noPhone.id,
      email: noPhone.email,
      email_confirm: true,
      app_metadata: { user_type: "recruiter", user_role: ["recruiter"] },
      user_metadata: recruiterMeta(noPhone.name),
    },
    {
      id: unconfirmed.id,
      email: unconfirmed.email,
      email_confirm: false,
      app_metadata: { user_type: "jobseeker", user_role: [] },
      user_metadata: {
        name: unconfirmed.name,
        phoneNumber: unconfirmed.mobile,
        user_type: "jobseeker",
        user_role: [],
      },
    },
    {
      id: invited.id,
      email: invited.email,
      email_confirm: false,
      app_metadata: { user_type: "recruiter", user_role: ["recruiter"] },
      user_metadata: recruiterMeta(invited.name, {
        onboarding_complete: false,
        phone_verified: false,
      }),
    },
  ];
  for (const body of extras) {
    const r = await authFetch(stack, "/admin/users", {
      key: stack.serviceKey,
      body: { ...body, password: PASSWORD },
    });
    if (r.status >= 300)
      throw new Error(
        `creating ${body.email} failed: ${r.status} ${JSON.stringify(r.json)}`
      );
  }
  // Open sign-up: no role is sent; the database trigger from 034 gives the jobseeker role.
  const signup = await authFetch(stack, "/signup", {
    key: stack.anonKey,
    body: {
      email: SIGNUP_JOBSEEKER.email,
      password: PASSWORD,
      data: {
        name: SIGNUP_JOBSEEKER.name,
        phoneNumber: SIGNUP_JOBSEEKER.mobile,
      },
    },
  });
  if (signup.status >= 300)
    throw new Error(
      `open sign-up failed: ${signup.status} ${JSON.stringify(signup.json)}`
    );
  return { signupUserId: signup.json.user?.id ?? signup.json.id };
}

/** Signs in with email and password; returns the access token. */
export async function signIn(stack, email, password = PASSWORD) {
  const r = await authFetch(stack, "/token?grant_type=password", {
    key: stack.anonKey,
    body: { email, password },
  });
  if (r.status !== 200)
    throw new Error(
      `sign-in of ${email} failed: ${r.status} ${JSON.stringify(r.json)}`
    );
  return r.json.access_token;
}
