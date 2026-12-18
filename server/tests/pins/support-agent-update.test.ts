// API pins for POST /api/support/tickets/:id/agent-update (server/src/routes/support/ticketAgentUpdate.ts): the agent's
// one save (a reply and/or the status, priority and hours) and the rule that at most ONE email goes to the requester:
//   * only the agent may (everybody else gets 404 and nothing changes);
//   * a public reply sends the reply email (the new status is told in it), no public reply and a status that tells the
//     requester (waiting on client, resolved) sends the status email, everything else sends nothing;
//   * every refusal is answered before anything is written.
// The tickets are made directly as the service role (as in support-patch.test.ts), so the hourly allowance of new
// tickets and the mails of a new ticket are not touched. The message allowance of the agent (30 an hour for the whole
// server process, counted by the server for every request that carries a message, shared with the other support pin
// files; the helper `as` only counts POST .../messages) is used by about 20 requests of this file.
// The recorded mails hold no text, only the lengths and the subject, so which email went is pinned by the route's own
// `emailed` answer, and by the length of the mail (a reply email with a status in it is longer than the same without).
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { STAFF } from "../seed/ids.mjs";
import { stack, supabase } from "../support/api";
import {
  as,
  AGENT,
  BASE,
  pin,
  ROLES,
  Scenario,
  supportMails,
  uploadAttachment,
} from "./support-helpers";

const E = "agent update";
type Body = Record<string, unknown>;
const update = (body: unknown) => ({ method: "POST", body });
const url = (id: string) => `${BASE}/tickets/${id}/agent-update`;

/** A new open ticket of the seeded sales account, as the service role (the same row the create route stores). */
async function makeTicket(): Promise<{ id: string }> {
  const s = stack();
  const r = await supabase("/rest/v1/support_tickets", {
    method: "POST",
    token: s.serviceKey,
    key: s.serviceKey,
    headers: { Prefer: "return=representation" },
    body: {
      idempotency_key: randomUUID(),
      type: "bug",
      title: "Scene for a pin",
      urgency: "annoying",
      priority: "p2",
      status: "open",
      requester_id: STAFF.sales.id,
      requester_name: "Test Sales",
      requester_email: STAFF.sales.email,
      requester_roles: ["sales"],
      locale: "en",
    },
  });
  expect(r.status, r.text).toBeLessThan(300);
  return { id: r.json[0].id as string };
}

/** Waits until the server has recorded one more support mail than `before`; returns that mail. */
async function nextMail(before: number) {
  const end = Date.now() + 8000;
  while (supportMails().length <= before) {
    if (Date.now() > end) throw new Error("no support mail was recorded");
    await new Promise((r) => setTimeout(r, 50));
  }
  return supportMails()[before];
}

describe("POST /api/support/tickets/:id/agent-update", () => {
  it("only the agent may; every other account is told there is no such ticket and nothing changes", async () => {
    const sc = new Scenario();
    const t = await makeTicket();
    for (const role of ROLES)
      await sc.call(
        `as ${role}`,
        role,
        url(t.id),
        update({ body: `A reply from ${role}`, status: "resolved" })
      );
    await sc.call("the ticket afterwards", AGENT, `${BASE}/tickets/${t.id}`);
    const result = await sc.result(1); // the agent's reply, with the new status in it
    expect(
      Object.fromEntries(
        sc.steps.slice(0, ROLES.length).map((s) => [s.as, s.status])
      )
    ).toEqual({
      admin: 404,
      superadmin: 200,
      recruiter: 404,
      bookkeeper: 404,
      recruiter_manager: 404,
      accountant_manager: 404,
      sales: 404,
      recruiter_director: 404,
      jobseeker: 404,
    });
    const after = sc.steps[sc.steps.length - 1].answer as any;
    expect(after.ticket.status).toBe("resolved");
    expect(after.messages.map((m: any) => m.body)).toEqual([
      "A reply from superadmin",
    ]);
    await pin(E, 1, "every account", result);
  });

  it("one save, one email: what the requester is told for each way of saving", async () => {
    const sc = new Scenario();
    const mailLength: Record<string, { html: number; text: number }> = {};
    const save = async (name: string, body: Body) => {
      const t = await makeTicket();
      const before = supportMails().length;
      const r = await sc.call(name, AGENT, url(t.id), update(body));
      expect(r.status, `${name}: ${r.text}`).toBe(200);
      if (r.json.emailed !== "none") {
        const mail = await nextMail(before);
        mailLength[name] = { html: mail.htmlLength, text: mail.textLength };
      }
      return r.json;
    };
    const text = "We looked at it";
    const a = await save("reply only", { body: text });
    const b = await save("reply and resolved", {
      body: text,
      status: "resolved",
    });
    const c = await save("resolved only", { status: "resolved" });
    const d = await save("waiting on client only", {
      status: "waiting_on_client",
    });
    const e = await save("priority and hours only", {
      priority: "p1",
      effortHours: 2,
    });
    const f = await save("internal note and resolved", {
      body: "Internal: the long note that must not reach the requester",
      isInternal: true,
      status: "resolved",
    });
    const g = await save("internal note only", {
      body: "Internal: look later",
      isInternal: true,
    });
    const h = await save("reply and in progress", {
      body: text,
      status: "in_progress",
    });
    const i = await save("reply, waiting on client and hours", {
      body: text,
      status: "waiting_on_client",
      effortHours: 1.5,
    });
    const j = await save("reply, priority and title", {
      body: text,
      priority: "p3",
      title: "A new title",
    });
    // reply (a), reply+resolved (b), resolved (c), waiting (d), internal+resolved (f), reply+in progress (h),
    // reply+waiting+hours (i), reply+priority+title (j); priority/hours (e) and the internal note (g) sent nothing
    const result = await sc.result(8);

    expect([a, b, c, d, e, f, g, h, i, j].map((x) => x.emailed)).toEqual([
      "reply",
      "reply",
      "status",
      "status",
      "none",
      "status",
      "none",
      "reply",
      "reply",
      "reply",
    ]);
    expect(a.message).toMatchObject({
      authorKind: "agent",
      isInternal: false,
      body: text,
    });
    expect(c.message).toBeNull();
    expect(e.message).toBeNull();
    expect(f.message).toMatchObject({ isInternal: true });
    expect(g.message).toMatchObject({ isInternal: true });
    expect([a, b, c, d, e, f, g, h, i, j].map((x) => x.ticket.status)).toEqual([
      "open",
      "resolved",
      "resolved",
      "waiting_on_client",
      "open",
      "resolved",
      "open",
      "in_progress",
      "waiting_on_client",
      "open",
    ]);
    expect([e.ticket.priority, e.ticket.effortMinutes]).toEqual(["p1", 120]);
    expect([i.ticket.effortMinutes]).toEqual([90]);
    expect([j.ticket.priority, j.ticket.title]).toEqual(["p3", "A new title"]);

    // the reply email with a status in it is the longer one (same words, same ticket title)
    expect(mailLength["reply and resolved"].html).toBeGreaterThan(
      mailLength["reply only"].html
    );
    expect(mailLength["reply and resolved"].text).toBeGreaterThan(
      mailLength["reply only"].text
    );
    // the status email does not carry the internal note: it is the very same mail as for a status alone
    expect(mailLength["internal note and resolved"]).toEqual(
      mailLength["resolved only"]
    );
    await pin(E, 2, "one email per save", result);
  });

  it("a reply with a file", async () => {
    const sc = new Scenario();
    const t = await makeTicket();
    const file = await uploadAttachment(AGENT, {
      name: "answer.txt",
      mime: "text/plain",
      content: "the answer\n",
    });
    await sc.call(
      "a reply with a file and a new status",
      AGENT,
      url(t.id),
      update({ body: "See the file", attachments: [file], status: "resolved" })
    );
    await sc.call("the ticket afterwards", AGENT, `${BASE}/tickets/${t.id}`);
    const result = await sc.result(1);
    expect(sc.steps[0].status).toBe(200);
    expect((sc.steps[1].answer as any).attachments).toHaveLength(1);
    await pin(E, 3, "a reply with a file", result);
  });

  it("what the server refuses, answered before anything is written", async () => {
    const sc = new Scenario();
    const t = await makeTicket();
    const path = url(t.id);
    const file = {
      path: `pending/${randomUUID()}/x.txt`,
      fileName: "x.txt",
      mimeType: "text/plain",
      sizeBytes: 3,
    };
    const post = (step: string, body: unknown, p = path) =>
      sc.call(step, AGENT, p, update(body));
    await post("no body at all", undefined);
    await post("nothing to save: an empty object", {});
    await post("nothing to save: the priority it has", { priority: "p2" });
    await post("nothing to save: the status it has", { status: "open" });
    await post("nothing to save: spaces only", { body: "  \n " });
    await post("nothing to save: only an internal flag", { isInternal: true });
    await post("a text that is not text", { body: 42, priority: "p1" });
    await post("a text of 10001 characters", {
      body: "x".repeat(10001),
      priority: "p1",
    });
    await post("a file without a message", {
      attachments: [file],
      priority: "p1",
    });
    await post("a file with a message of spaces", {
      body: "  ",
      attachments: [file],
      priority: "p1",
    });
    await post("six files", {
      body: "with files",
      attachments: Array.from({ length: 6 }, () => ({})),
      priority: "p1",
    });
    await post("a file under another user's folder", {
      body: "with a file",
      attachments: [file],
      priority: "p1",
    });
    await post("a wrong status and a message", {
      body: "hello",
      status: "paused",
    });
    await post("a wrong priority and a message", {
      body: "hello",
      priority: "p9",
    });
    await post(
      "a move that is not allowed (open to closed), with a message and a priority",
      {
        body: "closing it",
        status: "closed",
        priority: "p1",
      }
    );
    await post("an id that is not a uuid", { body: "hello" }, url("abc"));
    await post(
      "a uuid that is no ticket",
      { body: "hello" },
      url("00000000-0000-4000-8000-00000000ffff")
    );
    await sc.call("the ticket afterwards", AGENT, `${BASE}/tickets/${t.id}`);
    const result = await sc.result(0);
    expect(sc.steps.map((s) => s.status)).toEqual([
      400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400, 409,
      404, 404, 200,
    ]);
    const msg = (step: number) => (sc.steps[step].answer as any).error;
    expect(msg(2)).toBe("nothing to save");
    expect(msg(6)).toBe("body must be text");
    expect(msg(7)).toBe("body exceeds 10000 characters");
    expect(msg(8)).toBe("attachments need a message");
    expect(msg(9)).toBe("attachments need a message");
    expect(msg(10)).toBe("Maximum 5 attachments allowed");
    // nothing was written by any of them
    const after = sc.steps[sc.steps.length - 1].answer as any;
    expect(after.messages).toEqual([]);
    expect([after.ticket.status, after.ticket.priority]).toEqual([
      "open",
      "p2",
    ]);
    await pin(E, 4, "what the server refuses", result);
  });

  it("a ticket holds at most 200 messages: the status is not changed when the message is refused", async () => {
    const sc = new Scenario();
    const t = await makeTicket();
    const s = stack();
    const rows = Array.from({ length: 200 }, (_, i) => ({
      ticket_id: t.id,
      author_name: "Test",
      author_kind: "agent",
      body: `filler ${i}`,
    }));
    const insert = await supabase("/rest/v1/support_ticket_messages", {
      method: "POST",
      token: s.serviceKey,
      key: s.serviceKey,
      body: rows,
      headers: { Prefer: "return=minimal" },
    });
    expect(insert.status, insert.text).toBeLessThan(300);
    await sc.call(
      "a reply and a new status on a full ticket",
      AGENT,
      url(t.id),
      update({ body: "one too many", status: "resolved", priority: "p1" })
    );
    await sc.call("the ticket afterwards", AGENT, `${BASE}/tickets/${t.id}`);
    await sc.call(
      "the status alone still works on a full ticket",
      AGENT,
      url(t.id),
      update({ status: "resolved" })
    );
    const result = await sc.result(1); // the status alone
    expect(sc.steps.map((x) => x.status)).toEqual([409, 200, 200]);
    expect((sc.steps[0].answer as any).code).toBe("MESSAGE_LIMIT");
    const after = (sc.steps[1].answer as any).ticket;
    expect([after.status, after.priority]).toEqual(["open", "p2"]);
    await pin(E, 5, "the 200 message limit", result);
  });

  it("no token is 401 and a bad token 403", async () => {
    const path = url("00000000-0000-4000-8000-000000001005");
    expect(
      (await as("admin", path, { ...update({ body: "hi" }), token: "anon" }))
        .status
    ).toBe(401);
    expect(
      (await as("admin", path, { ...update({ body: "hi" }), token: "bad" }))
        .status
    ).toBe(403);
  });
});
