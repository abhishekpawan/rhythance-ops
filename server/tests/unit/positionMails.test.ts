// The two mails a position assignment sends to the jobseeker (services/position.assignment.mail.ts, moved out of
// routes/positions.ts by R-8s): what each builder returns from what the route looked up, every branch, with today's
// answers, the odd ones included (marked "odd"). The builders only return data (to, from, subject, text, html, an
// optional attachment); the route hands it to emailNotifier, which is the only thing that sends, and it is not touched
// here. A case that changes here changes a mail a jobseeker receives: stop and ask.
import { afterEach, describe, expect, it, vi } from "vitest";

// The templates reach `services/portalSettings.ts`, which exits the process when the Supabase address or key is unset
// (CI runs the unit step with no environment). Fake local values, set before those imports run, as in consentEmails.test.ts.
vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
});
import {
  buildAssignmentEmail,
  buildRemovalEmail,
} from "../../src/services/position.assignment.mail.js";

const position = {
  title: "Forklift Operator",
  client_name: "Apex Logistics",
  street_address: "1 Dock Rd",
  city: "Toronto",
  province: "ON",
  postal_code: "M1M 1M1",
  employment_type: "Full-time",
  employment_term: "Permanent",
  start_date: "2026-06-10",
  end_date: "2026-09-10",
  position_category: "Warehouse",
  experience: "1-3 years",
  payrate_type: "Hourly",
  regular_pay_rate: "20.50",
  premium_pay_rate: "25",
  task_time: "Day shift",
  number_of_positions: 4,
};
const base = {
  candidateName: "Nora North",
  position,
  candidateEmail: "nora@example.test",
  from: "Team <team@example.test>",
};

afterEach(() => vi.restoreAllMocks());

describe("buildAssignmentEmail", () => {
  it("returns to, from, a subject taken from the text's first line, the rest as text, and html", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const mail = buildAssignmentEmail({
      ...base,
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect(Object.keys(mail).sort()).toEqual([
      "from",
      "html",
      "subject",
      "text",
      "to",
    ]);
    expect(mail.to).toBe("nora@example.test");
    expect(mail.from).toBe("Team <team@example.test>");
    expect(mail.subject).toBe(
      "Assignment Confirmation: Forklift Operator at Apex Logistics (Toronto)"
    );
    expect(mail.text.startsWith("Subject:")).toBe(false);
    expect(mail.text.startsWith("Congratulations, Nora!")).toBe(true);
    expect(mail.text).toContain("Forklift Operator");
    expect(mail.text).toContain("$20.50 / Hourly");
    expect(typeof mail.html).toBe("string");
    expect(mail.html).toContain("Forklift Operator");
    expect(mail.html).toContain("Nora");
  });
  it("the pay rate type is printed as it is stored: the English value (R-8b 3d, inbox 135), and an old row's other word unchanged", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const english = buildAssignmentEmail({
      ...base,
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect(english.text).toContain("$20.50 / Hourly");
    expect(english.html).toContain("/ Hourly");
    const old = buildAssignmentEmail({
      ...base,
      position: { ...position, payrate_type: "Horaire" },
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect(old.text).toContain("$20.50 / Horaire");
  });
  it("uses the first word of the name, and 'Candidate' when there is no name", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const noName = buildAssignmentEmail({
      ...base,
      candidateName: undefined,
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect(noName.text.startsWith("Congratulations, Candidate!")).toBe(true);
    const blank = buildAssignmentEmail({
      ...base,
      candidateName: "",
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect(blank.text.startsWith("Congratulations, Candidate!")).toBe(true);
  });
  it("with no position row at all it still builds a mail, with empty details", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const mail = buildAssignmentEmail({
      ...base,
      position: undefined,
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect(mail.subject).toBe("Assignment Confirmation");
    expect(mail.to).toBe("nora@example.test");
  });
  it("odd: a missing detail is shown as empty text, never as 'undefined'", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const mail = buildAssignmentEmail({
      ...base,
      position: { title: "Only a title" },
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect(mail.text).not.toContain("undefined");
    expect(mail.html).not.toContain("undefined");
  });
  it("a handbook that was downloaded is attached, and the log says so", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const attachment = {
      content: "QUJD",
      filename: "Handbook.pdf",
      type: "application/pdf",
      disposition: "attachment",
    };
    const mail = buildAssignmentEmail({
      ...base,
      handbookAttachment: attachment,
      attachHandbook: true,
    });
    expect(mail.attachments).toEqual([attachment]);
    expect(log).toHaveBeenCalledWith(
      "[EmailNotifier] Added employee handbook attachment to email"
    );
  });
  it("odd: an attachment is added whenever one is given, even if attachHandbook is false", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const mail = buildAssignmentEmail({
      ...base,
      handbookAttachment: { filename: "x.pdf" },
      attachHandbook: false,
    });
    expect(mail.attachments).toEqual([{ filename: "x.pdf" }]);
  });
  it("a handbook that was wanted but not downloaded: no attachment key, and the log says it was sent without", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const mail = buildAssignmentEmail({
      ...base,
      handbookAttachment: null,
      attachHandbook: true,
    });
    expect("attachments" in mail).toBe(false);
    expect(log).toHaveBeenCalledWith(
      "[EmailNotifier] No handbook attachment available, sending email without attachment"
    );
  });
  it("no handbook wanted: no attachment key and no log line", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const mail = buildAssignmentEmail({
      ...base,
      handbookAttachment: null,
      attachHandbook: false,
    });
    expect("attachments" in mail).toBe(false);
    expect(log).not.toHaveBeenCalled();
  });
});

describe("buildRemovalEmail", () => {
  it("returns to, from, the fixed subject, the rest as text, and html", () => {
    const mail = buildRemovalEmail(base);
    expect(Object.keys(mail).sort()).toEqual([
      "from",
      "html",
      "subject",
      "text",
      "to",
    ]);
    expect(mail.to).toBe("nora@example.test");
    expect(mail.from).toBe("Team <team@example.test>");
    expect(mail.subject).toBe("Position Assignment Update");
    expect(mail.text.startsWith("Hi Nora,")).toBe(true);
    expect(mail.text).toContain("Position: Forklift Operator");
    expect(mail.text).toContain("Location: Toronto, ON");
    expect(mail.text).toContain("Type: Full-time / Permanent");
    expect(mail.text).toContain("End Date: 2026-09-10");
    expect(mail.html).toContain("Forklift Operator");
  });
  it("no name: 'Candidate' is the first word; the text's greeting is 'Hi Candidate,'", () => {
    const mail = buildRemovalEmail({ ...base, candidateName: undefined });
    expect(mail.text.startsWith("Hi Candidate,")).toBe(true);
  });
  it("with no position row at all it still builds a mail, with empty details", () => {
    const mail = buildRemovalEmail({ ...base, position: undefined });
    expect(mail.subject).toBe("Position Assignment Update");
    expect(mail.text).toContain("Position: ");
    expect(mail.text).not.toContain("undefined");
  });
  it("the end date, category and experience lines appear only when there is a value", () => {
    const mail = buildRemovalEmail({
      ...base,
      position: { title: "T" },
    });
    expect(mail.text).not.toContain("End Date:");
    expect(mail.text).not.toContain("Category:");
    expect(mail.text).not.toContain("Experience:");
    const full = buildRemovalEmail(base);
    expect(full.text).toContain("Category: Warehouse");
    expect(full.text).toContain("Experience: 1-3 years");
  });
  it("odd: the removal mail carries no attachment even when the assignment mail would", () => {
    const mail = buildRemovalEmail(base) as Record<string, unknown>;
    expect("attachments" in mail).toBe(false);
  });
});
