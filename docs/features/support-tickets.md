# Support tickets

An in-portal help desk: staff report a bug, ask for a change or feature, or ask a question; a **super admin acts as the support agent**. The module is for internal staff only and is hidden from jobseekers everywhere (menu, route guard and API).

Routes: `/support` (list), `/support/new`, `/support/:id`. Access for the pages is `SUPPORT_ROLES` (all internal staff roles, see [role-access-control.md](../role-access-control.md)).

## People involved

| Who | How the code decides | What they can do |
| --- | --- | --- |
| **Requester** | Any logged-in user who is not a jobseeker | Create tickets, reply on their own tickets, confirm a resolution, reopen |
| **Shared viewer** | `admin`, `recruiter`, `recruiter_manager`, `recruiter_director` (`SUPPORT_SHARED_VIEW_ROLES`) | Also see everyone's tickets (`scope=all`) |
| **Agent** | `superadmin` in the user's roles, or a staff account (admin or recruiter) whose email is listed in the portal setting `access.supportAgentEmails` (exact, case ignored) | See all tickets, reply publicly or with internal notes, change status, priority, title, assignee and effort |

The support pages ask the server who they are with `GET /api/support/me` (`isAgent`, `canViewShared`) instead of reading the role in the browser.

A user who is neither the owner nor an agent gets "not found" for a ticket (not "forbidden"), so ticket ids do not leak.

## Ticket fields

- **Type:** `bug`, `change`, `feature`, `question`.
- **Urgency** (chosen by the requester): `blocked`, `annoying`, `not_urgent`.
- **Priority** (`p1`, `p2`, `p3`): starts from the urgency the requester chose (`blocked` p1, `annoying` p2, `not_urgent` p3) and the agent can change it.
- **Status:** `open`, `in_progress`, `waiting_on_client`, `resolved`, `closed`. Every change is recorded in `support_ticket_status_events`.
- Title up to 200 characters; messages up to 10,000 characters; the agent can record effort in hours (stored as minutes).
- Ticket reference shown to people: `SUP-0001`, `SUP-0002`, and so on.
- Diagnostic context is captured with the ticket: the page (route and the page the user came from), language, browser, operating system, build and deployment, the user's id and roles, plus the last 5 console errors and last 5 failed requests (errors trimmed to 300 characters) (`client/src/lib/supportContext.ts`, `server/src/services/support.context.ts`).

## Lifecycle

1. Requester creates a ticket (optionally with attachments) and the support team is emailed (#16).
2. Both sides exchange messages. Agents can mark a message **internal**, which is never shown to the requester and never emailed.
3. The agent saves one form (reply, status, priority, hours); the requester gets at most one email: the reply (#19, with the new status in it when it changed) or, with no public reply, the status email when the status becomes `waiting_on_client` or `resolved` (#20).
4. A resolved ticket is closed when the requester confirms (`POST /tickets/:id/confirm`), or **automatically after 7 days** without a response (`support_auto_close_resolved`, run by a daily `pg_cron` job at 03:30 UTC; the record keeps who closed it: `client`, `agent` or `auto`).
5. A resolved or closed ticket can be reopened by its owner or an agent. An owner can reopen a ticket **for 14 days after it was closed**; after that they must open a new ticket.

## Attachments

Direct upload to the private `support-attachments` Supabase Storage bucket using signed URLs (`POST /attachments/sign`, `GET /attachments/:id/url`). Allowed: PNG, JPEG, WebP, GIF, PDF, plain text/log and CSV files, at most 10 MB each and 5 per submission. Type, extension, size and storage presence are re-checked on the server before anything is saved. Only the ticket owner or an agent can open an attachment.

## API (`/api/support`, `server/src/routes/support/`)

| Endpoint | Who |
| --- | --- |
| `POST /tickets`, `GET /tickets` (`scope=mine` default or `all`, `status`, `page`, `limit` up to 100), `GET /tickets/:id` | requester or agent |
| `POST /tickets/:id/messages` | owner or agent |
| `POST /tickets/:id/confirm` | owner, ticket must be `resolved` |
| `POST /tickets/:id/reopen` | owner or agent |
| `POST /tickets/:id/agent-update` | agent only; one save of an optional message (`body`, `isInternal`, `attachments`, as `POST /messages`) and the `PATCH` fields. Everything is checked before anything is written (400 for a bad field, `body must be text`, `body exceeds 10000 characters`, `attachments need a message`, a bad attachment, `nothing to save`; 409 `MESSAGE_LIMIT` when the ticket is full, `INVALID_TRANSITION` for a refused move). Then the status and fields (`server/src/services/support.applyPatch.ts`, shared with `PATCH`), then the message and its files. Answers `{ success, ticket, message, emailed: "reply" \| "status" \| "none" }`: at most one email, see the rule above |
| `PATCH /tickets/:id` | agent only (status, priority, title, assignee, effort); who may change which field is `PATCHABLE_FIELDS` in `support.permissions.ts`, what each field accepts is the table in `support.patchFields.ts` |
| `POST /attachments/sign`, `GET /attachments/:id/url` | requester or agent (download: ticket owner or agent) |

Status changes and messages go through database functions (`support_change_status`, `support_add_message`, and so on in `027_support_module.sql`) so the status history, the allowed moves between statuses and the reopen window are enforced in one place; the server keeps no second copy of the moves.

The ticket list asks the database only for the columns its serializer writes for the viewer (`ticketColumnsFor` in `support.serializers.ts`): everyone but the agent gets no technical context, requester email, assignee or effort. A new column that a serializer should show must be added to that list too (the list pins fail if it is not).

## Signed-out help

People who cannot sign in (stuck on the phone code, a broken reset link, no access) reach support through a public form. `POST /api/support/public/tickets` (`server/src/routes/support/publicTicketCreate.ts`, mounted first in `routes/support/index.ts`, no auth) takes `{ name, email, message, locale?, context?, idempotencyKey, website? }` and answers `{ success: true }` and nothing else: no ticket number, and the same answer whether or not the address has an account (accounts are never looked up). A bad input is `400 { success: false, error, code: "INVALID_INPUT" }` (name 1 to 100 characters, a valid email of at most 254, message 1 to 4000, `idempotencyKey` a UUID).

- **Stored as:** no requester (`requester_id` null), `requester_roles` `["signed_out"]` (the marker the code tests with `isSignedOutTicket`, `support.signedOut.ts`), type `bug`, urgency `blocked` (priority p1), title `Sign-in help: <first line, 80 characters>`. The context is cleaned like any other (no user).
- **Limits** (`supportRateLimits.ts`, counted in memory, refusals included): 5 requests an hour per address (`req.ip`) and 50 an hour for the whole form; over either is a 429.
- **Honeypot:** the field `website` is hidden in the form; a bot that fills it gets `{ success: true }` and nothing is stored or sent.
- **Replay:** a key that already belongs to a ticket (anyone's) gets `{ success: true }`, no second ticket, no email.
- **Emails:** only the support team is told (#16). Nothing is ever sent to the address the visitor typed when the ticket is created, so the form cannot be used to send mail to strangers. When an agent replies or sets `waiting_on_client` / `resolved` (#19, #20) the email does go to that address, but without the portal link (they cannot open it): it asks them to reply to the email, and the message carries the first support "to" address as reply-to. If no support address is set, the normal email is sent.

## Emails

Five emails, #16 to #20, described in [email-triggers.md](../email-triggers.md). A save through `agent-update` sends at most one of them to the requester. Notifications to the support team go to the Portal Settings `email.supportNotifyTo` / `email.supportNotifyCc`; if "to" is empty, no notification is sent.

## Code

| Part | Location |
| --- | --- |
| Pages and components | `client/src/pages/Support/`; built on the shared pieces in `client/src/components/` (`Pagination`, `EmptyState`, `StatusBadge`, `Modal`, see [code-structure.md](../development/code-structure.md)) |
| API client | `client/src/services/api/support.ts` |
| Routes | `server/src/routes/support/` (`tickets.ts`, `ticketActions.ts`, `attachments.ts`, `publicTicketCreate.ts`) |
| Services | `server/src/services/support.*.ts` (permissions, email, attachments, serializers, context, errors) |
| Schema | `server/src/db/migration_v2/027_support_module.sql` (tables `support_tickets`, `support_ticket_messages`, `support_ticket_attachments`, `support_ticket_status_events`; private storage bucket; RLS) |
| Texts | `client/src/contexts/language/locales/{en,fr}/support.json` |
