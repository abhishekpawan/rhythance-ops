// API pins for the help form of people who are not signed in: POST /api/support/public/tickets
// (server/src/routes/support/publicTicketCreate.ts). No token: it answers `{ success: true }` and nothing else, stores
// a ticket with no requester (roles ["signed_out"], a bug, blocked so priority p1), and tells only the support team.
// Nothing is ever sent to the address the visitor typed. A reply from the agent on such a ticket goes to that address
// with the support address as reply-to (they cannot open the portal).
//
// The server allows 5 requests an hour per address (and 50 for the whole form), counting refusals too. Every test
// here comes from its own made-up address (the `X-Forwarded-For` header; the server trusts one proxy), and only the
// limiter test uses one address six times. The shared hourly allowance of the form is 50: this file makes about 30.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { AGENT, as, BASE, pin } from "./support-helpers";
import {
  brief,
  freshIp,
  kept,
  mailsSince,
  normalTicket,
  post,
  start,
  stored,
  SUPPORT_ADDRESS,
  valid,
  waitForMails,
} from "./support-public-helpers";

const E = "public ticket create";

describe("POST /api/support/public/tickets", () => {
  it("with no token it stores a signed-out ticket, tells the support team only, and answers nothing else", async () => {
    const from = start();
    const email = `success-${randomUUID()}@example.test`;
    const r = await post(
      valid({
        email: `  ${email.toUpperCase()}  `,
        name: "  Ada Visitor  ",
        message: `  ${"T".repeat(95)}\nsecond line  `,
        locale: "fr-CA-and-a-lot-more",
        context: {
          route: "/login?token=secret#top",
          language: "  fr  ",
          userId: "someone-else",
          roles: ["admin"],
          unknownKey: "dropped",
        },
      })
    );
    expect(r.status, r.text).toBe(200);
    expect(r.json).toEqual({ success: true });
    await waitForMails(from, 1);

    const rows = await stored(email);
    expect(rows).toHaveLength(1);
    const t = rows[0];
    // worked out from the route: no account, the marker role, a blocked bug (p1), the title is the first line cut at 80
    expect(t.requester_id).toBeNull();
    expect(t.requester_roles).toEqual(["signed_out"]);
    expect(t.type).toBe("bug");
    expect(t.urgency).toBe("blocked");
    expect(t.priority).toBe("p1");
    expect(t.requester_email).toBe(email);
    expect(t.requester_name).toBe("Ada Visitor");
    expect(t.title).toBe(`Sign-in help: ${"T".repeat(80)}`);
    expect(t.locale).toBe("fr-CA-and-");

    // one message, to the support address; none to the visitor
    const sent = mailsSince(from);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toEqual([SUPPORT_ADDRESS]);
    expect(sent[0].replyTo).toBeUndefined();
    expect(JSON.stringify(sent)).not.toContain(email);

    await pin(E, 1, "success", {
      answer: { status: r.status, json: r.json },
      stored: kept(t),
      messagesSent: sent.map(brief),
    });
  });

  it("what the server refuses", async () => {
    const from = start();
    const long = (n: number) => "x".repeat(n);
    const cases: Array<[string, unknown]> = [
      ["no body at all", undefined],
      ["no name", valid({ name: undefined })],
      ["a name of spaces", valid({ name: "   " })],
      ["a name that is not text", valid({ name: 42 })],
      ["a name of 101 characters", valid({ name: long(101) })],
      ["no email", valid({ email: undefined })],
      ["an email without an at sign", valid({ email: "ada.example.test" })],
      ["an email with a space", valid({ email: "ada v@example.test" })],
      [
        "an email without a dot after the at sign",
        valid({ email: "ada@localhost" }),
      ],
      [
        "an email of 255 characters",
        valid({ email: `${long(243)}@example.com` }),
      ],
      ["no message", valid({ message: undefined })],
      ["a message of spaces", valid({ message: " \n  " })],
      ["a message of 4001 characters", valid({ message: long(4001) })],
      ["no idempotency key", valid({ idempotencyKey: undefined })],
      [
        "an idempotency key that is not a UUID",
        valid({ idempotencyKey: "abc" }),
      ],
    ];
    const steps: unknown[] = [];
    for (const [step, body] of cases) {
      const r = await post(body);
      steps.push({ step, status: r.status, answer: r.json });
      expect(r.status, step).toBe(400);
      expect(r.json.success, step).toBe(false);
      expect(r.json.code, step).toBe("INVALID_INPUT");
      expect(typeof r.json.error, step).toBe("string");
    }
    // the edges that are accepted: 100-character name, 4000-character message, 254-character email
    const edge = await post(
      valid({
        name: long(100),
        message: long(4000),
        email: `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.com`,
      })
    );
    expect(edge.status, edge.text).toBe(200);
    await waitForMails(from, 1); // only the accepted edge case tells the support team
    await pin(E, 2, "what the server refuses", {
      steps,
      messagesSent: mailsSince(from).map(brief),
    });
  });

  it("the honeypot answers success and creates and sends nothing", async () => {
    const from = start();
    const email = `bot-${randomUUID()}@example.test`;
    const r = await post(valid({ email, website: "http://spam.example" }));
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ success: true });
    // an empty field is what a person leaves: that one is a real request
    const human = await post(
      valid({ email: `human-${randomUUID()}@example.test`, website: "" })
    );
    expect(human.status, human.text).toBe(200);
    await waitForMails(from, 1);
    expect(await stored(email)).toHaveLength(0);
    const sent = mailsSince(from);
    expect(sent).toHaveLength(1);
    expect(JSON.stringify(sent)).not.toContain(email);
    await pin(E, 3, "honeypot", {
      answer: { status: r.status, json: r.json },
      messagesSent: sent.map(brief),
    });
  });

  it("the same key again answers success with no second ticket and no second message", async () => {
    const from = start();
    const email = `replay-${randomUUID()}@example.test`;
    const body = valid({ email });
    const first = await post(body);
    const again = await post({
      ...body,
      message: "a different text is ignored",
    });
    expect(first.json).toEqual({ success: true });
    expect(again.status).toBe(200);
    expect(again.json).toEqual({ success: true });
    await waitForMails(from, 1);
    const rows = await stored(email);
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Sign-in help: I cannot sign in");
    // the key of a ticket a signed-in person made gives the same plain answer, and nothing about that ticket
    const sharedKey = randomUUID();
    await normalTicket(sharedKey);
    const clash = await post(valid({ idempotencyKey: sharedKey }));
    expect(clash.status).toBe(200);
    expect(clash.json).toEqual({ success: true });
    await waitForMails(from, 1); // the first public one only; the clash added none
    await pin(E, 4, "the same key again", {
      first: first.json,
      again: again.json,
      clash: clash.json,
      ticketsStored: rows.length,
    });
  });

  it("the sixth request of an hour from one address is refused", async () => {
    // worked out from src/middleware/supportRateLimits.ts: 5 per address per hour, refusals counted too
    const ip = freshIp();
    const answers: number[] = [];
    for (let i = 0; i < 5; i++) answers.push((await post({}, ip)).status); // refusals for lack of a name
    expect(answers).toEqual([400, 400, 400, 400, 400]);
    const sixth = await post(valid(), ip);
    expect(sixth.status).toBe(429);
    expect(sixth.json).toEqual({
      success: false,
      error: "Too many requests, please try again later.",
    });
    expect(await stored("ada.visitor@example.test")).toHaveLength(0);
    // another address is not affected
    const other = await post({}, freshIp());
    expect(other.status).toBe(400);
  });

  it("an agent's reply on a signed-out ticket goes to the visitor with the support address as reply-to", async () => {
    const email = `reply-to-${randomUUID()}@example.test`;
    const from = start();
    const made = await post(valid({ email }));
    expect(made.status, made.text).toBe(200);
    await waitForMails(from, 1);
    const [ticket] = await stored(email);

    const agent = await as(AGENT, `${BASE}/tickets/${ticket.id}/messages`, {
      method: "POST",
      body: { body: "Try the sign-in page again in five minutes." },
    });
    expect(agent.status, agent.text).toBe(200);
    await waitForMails(from, 2);
    // waiting on the client, then resolved: the status emails also ask for a reply by email
    for (const status of ["waiting_on_client", "resolved"]) {
      const r = await as(AGENT, `${BASE}/tickets/${ticket.id}`, {
        method: "PATCH",
        body: { status },
      });
      expect(r.status, r.text).toBe(200);
    }
    await waitForMails(from, 4);

    const sent = mailsSince(from);
    expect(sent).toHaveLength(4);
    const [created, reply, waiting, resolved] = sent;
    expect(created.to).toEqual([SUPPORT_ADDRESS]);
    expect(created.replyTo).toBeUndefined();
    for (const m of [reply, waiting, resolved]) {
      expect(m.to).toEqual([email]);
      expect(m.replyTo).toEqual([SUPPORT_ADDRESS]);
      expect(m.asksReplyByEmail).toBe(true);
    }
    await pin(E, 5, "replies to a signed-out ticket", {
      messagesSent: sent.map(brief),
    });
  });

  it("a ticket of a signed-in person keeps the portal link and no reply-to", async () => {
    const from = start();
    const made = await normalTicket(randomUUID());
    const reply = await as(AGENT, `${BASE}/tickets/${made.id}/messages`, {
      method: "POST",
      body: { body: "A normal reply" },
    });
    expect(reply.status, reply.text).toBe(200);
    await waitForMails(from, 1);
    const [toRequester] = mailsSince(from);
    expect(toRequester.replyTo).toBeUndefined();
    expect(toRequester.asksReplyByEmail).toBeUndefined();
  });
});
