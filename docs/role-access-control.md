# Role Access Control

This file is the source of truth for role-based access in the portal.

## Roles

- `admin`
- `recruiter`
- `bookkeeper`
- `recruiter_manager`
- `accountant_manager`
- `sales`
- `recruiter_director`
- `jobseeker`

### Super admin

`superadmin` is not one of the page roles above. It is an extra value inside a user's `user_role` list (Supabase user metadata) that is added to a user who is normally also `admin`. The client reads it with `isSuperAdmin` (`client/src/lib/auth.ts`) and guards pages with `SuperAdminRoute`; the server uses `requireSuperAdmin` (`server/src/middleware/superAdmin.ts`). Super admins have no extra access to normal pages; they alone get the pages and actions marked "super admin" below.

## Page-Level Access

These rules map directly to the hamburger menu pages and route guards.

### Common Pages

| Page | Allowed roles |
| --- | --- |
| Dashboard | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `sales`, `recruiter_director`, `jobseeker` |
| Calendar | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `sales`, `recruiter_director` |
| Training | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `sales`, `recruiter_director`, `jobseeker` |
| AI Chat | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `sales`, `recruiter_director`. What a question can read depends on the role and is enforced by the database (migration 037): change it together with the page lists, see [features/ai-chat.md](features/ai-chat.md) |
| Dropdown Options | `admin`, `recruiter_manager`, `accountant_manager`, `recruiter_director` |

### User Management

| Page | Allowed roles |
| --- | --- |
| All Users | `admin`, `recruiter_director` |
| Recruiter Hierarchy | `admin`, `recruiter_director` |
| Invite Recruiter/Accountant | `admin` (the server's invite and resend-invitation routes answer the admin only, so the screen is the admin's; since DEV-14, inbox 172) |

### Jobseekers

| Page | Allowed roles |
| --- | --- |
| All Jobseekers | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `recruiter_director` |
| Create Jobseeker | `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` |
| Jobseeker Drafts | `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` |
| SIN / Work Permit Management | `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` |
| My Positions (Jobseeker Portal) | `jobseeker` |
| Verification Pending / Rejected | `jobseeker` |

### Clients

| Page | Allowed roles |
| --- | --- |
| All Clients | `admin`, `recruiter_manager`, `accountant_manager`, `recruiter_director`, `sales` |
| Create Client | `admin`, `recruiter_manager`, `accountant_manager`, `recruiter_director` |
| Draft Clients | `admin`, `recruiter_manager`, `accountant_manager`, `recruiter_director` |

### Positions

| Page | Allowed roles |
| --- | --- |
| All Positions | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `recruiter_director`, `sales` |
| Create Position | `admin`, `recruiter_manager`, `recruiter_director` |
| Create Position Subcategory | `admin`, `recruiter_manager`, `recruiter_director`; only on portals where the `subcategory_positions` feature flag is on (otherwise the address redirects to login) |
| Draft Positions | `admin`, `recruiter_manager`, `recruiter_director` |
| Position Matching | `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` |

### Documents

| Page | Allowed roles |
| --- | --- |
| All Consent Documents | `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` |
| Create Consent Document | super admin (menu entry and route; it used to be offered to four roles, and the server refused all but the super admin after the last step: R-7b) |
| Consent Templates | super admin |

### System & Administration

| Page | Allowed roles |
| --- | --- |
| Email Template Preview (`/email-template-preview`) | super admin |
| Feature Flags (`/feature-flags`) | super admin |
| Portal Settings (`/portal-settings`) | super admin |

Metric Examples is no longer a routed page.

### Timesheets

| Page | Allowed roles |
| --- | --- |
| Timesheet Management | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `recruiter_director` |
| Create Bulk Timesheet (Client) | `admin`, `bookkeeper`, `recruiter_manager`, `recruiter_director` |
| Create Bulk Timesheet (Job Seeker) | `admin`, `bookkeeper`, `recruiter_manager`, `recruiter_director` |
| Bulk Timesheet List | `admin`, `bookkeeper`, `recruiter_manager`, `recruiter_director` |

### Finance

| Page | Allowed roles |
| --- | --- |
| Invoice Management | `admin`, `accountant_manager`, `bookkeeper` |
| Invoice List | `admin`, `accountant_manager`, `bookkeeper` |

### Reports

| Page | Allowed roles |
| --- | --- |
| Reports | `admin`, `bookkeeper`, `accountant_manager`, `recruiter_director`, `sales` |

### Support Tickets

| Page | Allowed roles |
| --- | --- |
| Support Tickets | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `sales`, `recruiter_director` |

Support agents (the people who answer tickets, change status and priority, and write internal notes) are **super admins**; see [features/support-tickets.md](features/support-tickets.md).

> [!IMPORTANT]
> The Support Ticket module is strictly for internal staff (`SUPPORT_ROLES`) and is **hidden from and inaccessible to `jobseeker` usertypes** across all navigation menus/dropdowns, route guards (`RoleRoute`), and backend API endpoints.

## Non-Menu Route Inheritance

These routes inherit the menu-page access above.

- Jobseeker details: `/jobseekers/:id` uses `All Jobseekers`
- Jobseeker edit/create helper routes: `/profile/create`, `/jobseekers/:id/edit`
  - `jobseeker` is also allowed for self-service onboarding/profile flow
- Jobseeker draft edit: `/jobseekers/drafts/edit/:id` uses `Jobseeker Drafts`
- Client view: `/client-management/view/:id` uses `All Clients`
- Client edit: `/client-management/edit/:id` uses `Create Client`
- Client draft edit: `/client-management/drafts/edit/:id` uses `Draft Clients`
- Position view: `/position-management/view/:id` uses `All Positions`
- Position edit: `/position-management/edit/:id` uses `Create Position`
- Position draft edit: `/position-management/drafts/edit/:id` uses `Draft Positions`
- Support ticket create: `/support/new` uses `Support Tickets`
- Support ticket details: `/support/:id` uses `Support Tickets`
- Consent detail: `/consent-dashboard/:documentId` uses `All Consent Documents`
- Timesheet detail view: `/timesheet-management/view/:id` uses `Bulk Timesheet List` / `Timesheet Management`
- Invoice detail view: `/invoice-management/view/:id` uses `Invoice Management`
- Reports subpages under `/reports/*` use `Reports`
- Onboarding consent: `/onboarding-consent` uses common authenticated user access
- Public routes (no auth required): `/consent` (document signing), `/terms-of-service`, `/privacy-policy`
- Public API endpoint for the signed-out help form: `POST /api/support/public/tickets` (no token, rate limited, creates a support ticket and tells the support team; see [features/support-tickets.md](features/support-tickets.md))

## Implementation Notes

- Frontend page access is centralized in `client/src/constants/accessControl.ts`.
- Menu visibility must follow the same constants as route guards.
- Route guards use exact role matching for page-level access.
- Legacy metadata roles are still normalized:
  - `manager` -> `recruiter_manager`
  - `accountant` -> `bookkeeper`
- A user's role is read from `app_metadata` (only the server can write it), never from `user_metadata`, which users can edit about themselves (migration 034, `server/src/utils/trustedRoles.ts`). Promote someone by writing `app_metadata.user_type` and `user_role`.

## Two-step login (staff)

Admin and recruiter accounts enter a phone code after the password; jobseekers sign in with email and password only and are never affected. The login screen alone cannot enforce this, because the browser holds Supabase's public key and can sign in to Supabase directly. The server therefore enforces it when the feature flag `staff_two_factor_enforced` is on for the portal (default on since 2026-11-19; the demo database stores it off):

- `POST /api/auth/validate-credentials` answers a staff account with `requiresTwoFactor: true` and **no session**. Staff are recognised by their role in `app_metadata`, not by their email.
- `POST /api/auth/complete-2fa` takes email, password and the code, checks the code with Twilio against the number **on file** (`app_metadata.twofa_phone`, written by migration 035 and by the first onboarding of an invited person), then signs in and records the new session in `staff_2fa_sessions`. A staff account with **no pinned number cannot sign in this way**: the number in `user_metadata` is something the person edits, so it is never used for staff (400 `NO_2FA_PHONE`, here, in `validate-credentials` and in `send-sign-in-code`; the screen shows the message in English and French, and an administrator pins the number). A missing or wrong code gives a 400 and no session.
- `authenticateToken` refuses a staff token whose session is not in `staff_2fa_sessions` (401 `TWO_FACTOR_REQUIRED`; the client signs out and returns to login). A recorded session is accepted for 90 days. If the lookup itself fails the answer is 503, not 401, so a database hiccup does not sign everyone out. If migration 035 is missing the check is skipped.
- `POST /api/auth/login` (password only) refuses staff with 403.
- **Staff come by sign-up with a company address or by invitation** (`POST /api/users/invite-recruiter`, admin only): `POST /api/auth/register` makes a recruiter (`user_role` `["recruiter"]`, the sign-up number pinned as `twofa_phone`) for an address that matches `access.staffEmailContains` (each entry ends with `$`, so only the end of the address counts; `access.staffEmailExcluded` wins), and a jobseeker for any other address.
- An invited staff member, who arrives with a session from the email link and has no number on file yet, proves a number with a code (`POST /api/auth/verify-otp` with their own `userId`; the server keeps the number in `app_metadata.verified_phone`), then calls `POST /api/auth/complete-onboarding`, which pins **that number only** and records the session. The route is for an account the auth service marked as invited (`invited_at`), that has not finished onboarding and has no pinned number: for everyone else it answers 403 `ONBOARDING_NOT_ALLOWED` (a staff account made another way gets its number from an administrator); no number is 400 `PHONE_REQUIRED`, a number no code was entered for 400 `PHONE_NOT_VERIFIED`.
- A phone number sent to `register` or `complete-onboarding` must be a valid number (7 to 15 digits, written with or without the "+", spaces or dashes): anything else is a 400 `INVALID_PHONE`; numbers are stored and compared as "+" and digits. `POST /api/auth/update-password` also needs the staff session to have passed the phone code (401 `TWO_FACTOR_REQUIRED`, like every other staff endpoint); for a jobseeker nothing changed. `GET /api/auth/check-email` and `check-phone` answer only whether the address or number is free, never the account.

Code: `server/src/services/staffTwoFactor.ts`, `server/src/routes/authSignIn.ts`, `server/src/middleware/auth.ts`. Tests: `server/tests/access/staff-two-factor.test.ts`.

**The phone-code endpoints.** `POST /api/auth/send-verification` and `POST /api/auth/verify-otp` are public (sign-up has no session) and text real numbers, so both are rate limited per phone number and per address (`middleware/otpRateLimits.ts`; counts live in the server's memory; defaults per hour: 8 sends and 20 checks per number, 100 sends and 200 checks per address; `OTP_SEND_LIMIT_PER_NUMBER`, `OTP_SEND_LIMIT_PER_ADDRESS`, `OTP_CHECK_LIMIT_PER_NUMBER`, `OTP_CHECK_LIMIT_PER_ADDRESS`, `OTP_RATE_LIMIT_WINDOW_MS` change them). Over the limit the answer is 429 `RATE_LIMITED` and nothing is sent. `verify-otp` with a `userId` writes the phone and `phone_verified` onto that account, so it needs that account's own session (401 without one, 403 `NOT_YOUR_ACCOUNT` for another account's id); without a `userId` it only checks the code. The limit on a number is shared by everyone who calls these two public endpoints, so they are not used for the sign-in code any more: `POST /api/auth/send-sign-in-code` takes email and password, checks them, and texts only the number on file (never a number the browser names), for staff accounts (by their role; while the flag is off, an address the portal settings list as staff counts too) and nowhere else (400 `TWO_FACTOR_NOT_REQUIRED` for a jobseeker, 400 `NO_2FA_PHONE` without a number, 401 for a wrong password, no text in any of those cases). Checking the password signs in on a throwaway client and ends only that session, so it never signs the person out on another device. Its limits count the account, not the number: after the password is right, 8 sends per account per hour (`OTP_SEND_LIMIT_PER_NUMBER`), and an address limit before the password is checked (`OTP_SEND_LIMIT_PER_ADDRESS`), so someone who knows only a staff member's number or email cannot use up that person's sign-in codes (`middleware/otpRateLimits.ts`, `routes/authSignInCode.ts`). What stays: the public `send-verification` (sign-up) still texts any number up to 8 times an hour, which can annoy the owner of a number, and Twilio Verify has its own limit per number (about 5 sends in 10 minutes) that those sends can use up. Tests: `server/tests/access/phone-code-endpoints.test.ts`, `sign-in-code.test.ts`.

**Sign-in errors.** The sign-in and phone-code routes send a stable `code` next to the English `error` text (`INVALID_CREDENTIALS`, `TOO_MANY_ATTEMPTS`, `INVALID_2FA_CODE`, `RATE_LIMITED`, …); the screens show `auth.errors.<CODE>` in the language of the page (`client/src/services/api/authErrors.ts`). A new code needs its texts in `en.json` and `fr.json` (a test checks).

**Turning it on for a portal:** apply migration 035 to its database, deploy the server and client, then switch the flag on in Feature Flags (a new portal now has it on without that step). Staff who are signed in at that moment are sent back to the login screen once. **If something goes wrong:** switch the flag off (Feature Flags), or if nobody can sign in, `delete from feature_flags where key = 'staff_two_factor_enforced'` in that database. Keep it off on the demo portals (their database stores `enabled=false`): the demo login signs in directly and would be refused.

**The data API (migration 039, 2026-11-20).** The browser can also call Supabase directly (data API and storage) with the session it holds, so the database's own staff checks follow the same rule: `has_role`, `has_user_role` and `has_scope` (and so `is_admin`, `is_recruiter` and every policy built on them: `jobseeker_profiles`, `ai_validation`, `recent_activities`, and the `jobseeker-documents`, `consent-documents` and `invoices` storage rules) are true for an admin or recruiter only when the sign-in session is in `staff_2fa_sessions` and at most 90 days old, while the flag is on (no flag row counts as on, like the server; the demo database stores it off and behaves as before). They call `staff_session_ok()`, which only the helpers (and the service key) can run. Jobseekers are not affected. Tests: `server/tests/access/staff-data-api-session.test.ts` (password-only session refused on profiles, files and writes; verified session works; someone else's or a 90-day-old session does not count; a second sign-in needs its own code; a jobseeker who writes `user_type: admin` into their own profile fields gains nothing). Undo: `ops/undo/039_undo.sql`. Run 039 **after** 034 and 032 whenever those are run again (they define the older helpers).

**Older policies that read `auth.users` (dropped by migration 040).** Thirty-three policies on `clients`, `positions`, `position_candidate_assignments`, `timesheets`, `consent_documents`, `consent_document_templates`, `consent_records`, `client_dropdown_options`, `email_checkpoint` and `invoices` decided "staff" by reading `auth.users.raw_user_meta_data`, a field the signed-in user can edit about themselves. A signed-in user cannot read `auth.users`, so each failed with "permission denied" for everybody and granted nothing (the portal reads these tables through the server's service key, never from the browser); they would have become a way in for anyone editing their own profile fields if `authenticated` were ever granted read on `auth.users`. 040 drops them. On `timesheets` and `invoices` the dead policies were also what stopped the own-row policies beside them ("Jobseekers can ... own timesheets", "Users can ... own invoices") from working through the data API, so 040 also revokes all privileges on those two tables from `anon` and `authenticated`: nobody reads or writes them through the data API, as before; the other eight tables have no policy left for a signed-in user and answer an empty list. A guard at the end of 040 fails the migration if a `public` policy still reads `auth.users`/`raw_user_meta_data` or either role still holds a privilege on the two tables. Tests: `server/tests/access/data-api-closed-tables.test.ts` (a jobseeker, a verified admin and a verified recruiter are refused on both tables for read, insert, update and delete; no rows and no writes on the other eight) and `server/tests/schema/schema.test.ts` (no `public` policy reads `auth.users`). Undo (the grant only): `ops/undo/040_undo.sql`. Run 040 after 032 when 032 is run again (it puts three invoice policies back).

## Action-Level Permissions

These are not the page-level rules. They must be enforced separately inside pages and APIs.

| Action | Allowed roles |
| --- | --- |
| Assign roles in All Users | `admin`, `recruiter_director` |
| Delete jobseeker profile | `admin`, `recruiter_manager`, `recruiter_director` |
| Delete Client | `admin`, `recruiter_manager`, `recruiter_director` |
| Delete Position | `admin`, `recruiter_manager`, `recruiter_director` |
| Remove assigned jobseeker from a position | `admin`, `recruiter_manager`, `recruiter_director` |
| Invite Recruiter/Accountant submit action, and "Invite Again" on the All Users page | `admin` |
| Edit Single Timesheet | `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `recruiter_director` |
| Delete Timesheet | `admin`, `bookkeeper`, `recruiter_manager`, `recruiter_director` |
| Edit Invoice | `admin`, `accountant_manager`, `bookkeeper` |
| Delete Invoice | `admin`, `accountant_manager`, `bookkeeper` |
| View All Support Tickets (`scope=all` shared view) | `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` |

## Where the server is looser or stricter than the UI

The tables above describe the **UI**. On the server, `authorizeRoles(["recruiter"])` (and `["admin", "recruiter"]`) is satisfied by *every* internal role (`recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `sales`, `recruiter_director`), so many APIs accept more roles than the menu shows. `authorizeExactRoles` is the strict variant. Known differences:

| Area | UI | API |
| --- | --- | --- |
| Create consent request | super admin | super admin only (the same since R-7b; before, the UI offered it to four roles and the others were refused with a 403 after the last step) |
| Dropdown options (add, change, delete) | admin, recruiter manager, accountant manager, recruiter director | admin only; reading is open to every internal role |
| Invite / resend invitation | admin | admin only (the same since DEV-14, inbox 172; before, the screen was open to the recruiter manager, the accountant manager and the recruiter director, who were refused after filling the form, and the director saw an "Invite Again" button that failed) |
| Consent templates (create, delete) | super admin | admin |
| Reports, invoices | roles in the tables above | any internal role |
| Clients and positions (`GET /api/clients`, `GET /api/positions`) | All Clients: `admin`, `recruiter_manager`, `accountant_manager`, `recruiter_director`, `sales`; All Positions: as in the Positions table | any internal role, so `recruiter` and `bookkeeper` can read the client list although they do not see the All Clients page. **Intended, not a gap:** the timesheet, invoice, report, consent and position screens read the lists to fill pickers. Changing a client or position is limited to the roles in the tables above. |
| Clients, writing (`POST /api/clients`, `PUT /api/clients/:id`, `POST /api/clients/draft`, `PUT` and `DELETE /api/clients/draft/:id`) | Create Client and Draft Clients: `admin`, `recruiter_manager`, `accountant_manager`, `recruiter_director` | the same four roles (exact match: `admin` includes the super admin; `CLIENT_WRITE_ROLES` in `server/src/config/clientRoles.ts`, kept equal to `CLIENT_CREATE_ROLES` and `CLIENT_DRAFT_ROLES` in `client/src/constants/accessControl.ts`). Since DEV-8 (inbox 93) `recruiter`, `bookkeeper`, `sales` and a jobseeker get 403 and nothing is stored; before, every staff role could write. Deleting a client is its own list (`DELETE /api/clients/:id`, see Delete Client above). Reads are unchanged. **Client drafts are shared** (inbox 94, R-6b): any of the four roles opens, changes and deletes any draft, whoever made it (the read by id and the delete used to answer 403 for another person's draft, so the Edit and Delete buttons of the drafts list failed on it); the creator stays the person who made it (a creator named in the body of a draft save is ignored) and the changer is the caller. `GET /api/clients/draft` and `PUT /api/clients/draft` without an id no longer exist as routes (they were never reached: `GET /:id` and `PUT /:id` took the word "draft" for an id); the answer is the same 404 "Client not found". Pinned in `server/tests/pins/clients-*.test.ts`. |
| Positions, writing (`POST /api/positions`, `PUT /api/positions/:id`, `POST /api/positions/draft`, `PUT /api/positions/draft/:id`) | Create / Edit Position and Draft Positions: `admin`, `recruiter_manager`, `recruiter_director` | the same three roles (exact match: `admin` includes the super admin; `POSITION_WRITE_ROLES` in `server/src/routes/positionWriteRoles.ts`, kept equal to `POSITION_CREATE_ROLES` and `POSITION_DRAFT_ROLES` in `client/src/constants/accessControl.ts`). Since DEV-11 (inbox 126) `recruiter`, `bookkeeper`, `accountant_manager`, `sales` and a jobseeker get 403 and nothing is stored. Deleting a position, assigning and removing a jobseeker are their own lists (above and in the table of actions). **Position drafts are shared** (inbox 129, R-8b; same rule as client drafts): any staff account opens (`GET /api/positions/draft/:id`) and deletes any draft, whoever made it (both used to answer 403 for another person's draft, so the Edit button of the drafts list signed the person out), and the three roles above save over any draft; the maker stays the person who made it (a maker named in the body of a draft save is ignored) and the last saver is the caller. The position reads are unchanged. Pinned in `server/tests/pins/positions-create.test.ts`, `positions-update.test.ts` and `position-drafts.test.ts`. |
| Jobseekers, reading and status (`GET /api/jobseekers`, `GET /api/jobseekers/profile/:id`, `PUT /api/jobseekers/profile/:id/status`, `PUT /api/jobseekers/profile/:id/activate`) | All Jobseekers, the profile view, Update Status and Mark Active: `admin`, `recruiter`, `bookkeeper`, `recruiter_manager`, `accountant_manager`, `recruiter_director` | the same six roles (exact match: `admin` includes the super admin; `JOBSEEKER_VIEW_ROLES` in `server/src/config/jobseekerRoles.ts`, kept equal to `JOBSEEKER_LIST_ROLES` in `client/src/constants/accessControl.ts`). `sales` and any other role get 403 before anything is read. A jobseeker reads only their own profile and may put it back to pending (the Edit Profile form does after a save), nothing else. Since DEV-12 (inbox 158). A jobseeker's own save of a verified profile (`PUT .../update`) moves it to pending in the same update, so staff check the changed identity and documents again; a staff edit leaves the status (inbox 167). |
| Jobseekers, writing (`PUT /api/jobseekers/profile/:id/update` for staff, `GET`, `POST` and `DELETE /api/jobseekers/drafts`, `GET /api/jobseekers/drafts/:id`, `PUT /api/jobseekers/drafts/:id` for staff, `POST /api/profile/submit`, `GET /api/profile/check-email`) | Create Profile, Edit, Drafts and SIN / Work Permit management: `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` | the same four roles (`JOBSEEKER_WRITE_ROLES`, kept equal to `JOBSEEKER_MANAGEMENT_CREATE_ROLES` and `JOBSEEKER_DRAFT_ROLES` in `client/src/constants/accessControl.ts`); `bookkeeper`, `accountant_manager` and `sales` get 403 and nothing is stored or mailed. **A jobseeker** keeps their own profile (read, update), their own draft (`PUT /api/jobseekers/drafts/:id` on a draft that is theirs) and their own create: `POST /api/profile/submit` and `GET /api/profile/check-email` only for their own sign-in e-mail address (compared trimmed, in lower case), which makes no new account and returns no password; any other address is 403. A jobseeker's own create and update **ignore the staff-only fields** (`employeeId`, `payRate`, `billRate`, `payrateType`, `paymentMethod`, `cashDeduction`, `hstGst`, `sinPayrollHoursCap` and the overtime fields): an update leaves the stored values as they were, a create stores what the jobseeker form leaves. `POST /api/profile/submit` by staff makes a confirmed account for a new address (random password in the answer, welcome e-mail), joins the profile to an existing jobseeker account without changing its phone number, and answers 409 (nothing stored, no e-mail) for an address that belongs to a staff account. Deleting a profile is its own list (above). Since DEV-12 (inbox 158 to 161). Tests: `server/tests/pins/jobseekers-*.test.ts`, `profile-draft-and-email.test.ts`, `server/tests/unit/jobseekerStaffFields.test.ts`. |
| A jobseeker's positions (`GET /api/positions/candidate/:candidateId/assignments`) | the "By jobseeker" list on a jobseeker's profile (staff) and My Positions (the jobseeker) | any internal role: any jobseeker's positions, every field. **A jobseeker gets only their own** (`:candidateId` is the caller's user id; another id is a 403 before anything is read), **and without the agency's pay rates, bill rate and markup** (`regularPayRate`, `premiumPayRate`, `billRate`, `markup`, `overtimeBillRate`, `overtimePayRate`); My Positions shows none of them. Since DEV-11 (inbox 127). Tests: `server/tests/pins/positions-assignments.test.ts`, `server/tests/unit/candidateAssignmentsAccess.test.ts`. |
| Staff user list and changing a manager (`GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id/manager`) | All Users and Recruiter Hierarchy: `admin`, `recruiter_director` | the same two roles (exact match: `admin` includes the super admin). Since DEV-3 no other staff role gets it: no other screen uses them; the list returns every staff member's email, phone and sign-in times, and the manager change rewrites the hierarchy. |

| Timesheets, writing (`POST /api/timesheets`, `PUT` and `DELETE /api/timesheets/:id`, `PATCH /api/timesheets/:id/document`, `POST /api/timesheets/send-email/:id`) | the Timesheets pages above | any internal role. **A jobseeker is refused (403) on all five, their own rows included** (DEV-6, inbox 66): no screen offers timesheet entry to a jobseeker, and before DEV-6 the server let one create a timesheet on any profile with any pay. For every role, on create and update, `jobseeker_profile_id` must belong to `jobseeker_user_id` (400 otherwise; a staff update that moves a row to another profile changes both ids together). Reads stay: a jobseeker reads only their own rows (`GET /api/timesheets`, `GET /api/timesheets/:id`, `GET /api/timesheets/jobseeker/:userId`, `GET /api/timesheets/generate-invoice-number`). The server still takes pay and bill from the browser; recalculating them on the server is a later product decision. |
| Invoices (`/api/invoices`) | the Invoice pages above | The server answers: create, update, number, a client's timesheets, delete, document record and send-email: any internal role. **A jobseeker is refused (403) on all seven, their own invoices included** (DEV-7, inbox 79): no screen offers invoices to a jobseeker, and before DEV-7 the server let one create an invoice for any client with any amount and change their own drafts (none was made on the four live databases). Reads stay: list and get also let a jobseeker in, scoped to the invoices they made (`created_by_user_id`), so in practice an empty list. Pinned in `server/tests/pins/invoices-jobseeker.test.ts`. The server stores the totals the browser sends and checks none of them. |
| Consent records of one person (`GET /api/consent/entity-records/:consentableId`) | the consent list on a jobseeker profile and on a client's page | any internal role: any person, any type (jobseeker profile or client), every column. **A jobseeker reads only the records of their own jobseeker profile**, without the signing token (`consent_token`) and the IP address; another person's id, another type, or a jobseeker without a profile get 403 before any record is read. The decision is in `server/src/routes/consentEntityAccess.ts`; pinned in `server/tests/pins/consent-entity.test.ts`. |
| Jobseeker pay table (`GET /api/metrics/jobseekers/:candidateId/pay-table`) | the "Pay by job" card on the jobseeker dashboard, behind the `jobseeker_pay_table` flag | **jobseeker, own data only**: the role must be `jobseeker` and `:candidateId` the caller's own user id, otherwise 403 `Access denied`. **Staff (admin and every recruiter-type role) are refused too**, whoever's id they ask for: the table is the jobseeker's own pay, and a staff view would need its own decision. Flag off: 404 `Not available`. A row carries only the week-ending date, the position title, the hours and the gross pay; never a bill rate, invoice amount, client name, hourly pay rate or deduction. Tests: `server/tests/access/jobseeker-pay-table.test.ts`, `server/tests/unit/jobseekerPayTable.test.ts`. |

Each is tracked in [TODO.md](TODO.md) until the UI and API agree. Frontend access is always only a convenience; the server check is the real one.
