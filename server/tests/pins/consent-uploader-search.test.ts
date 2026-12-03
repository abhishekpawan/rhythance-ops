// API pin for the documents search by uploader (R-7b step 3, inbox 40, the consent place):
//   GET /api/consent/documents?search=<text> also finds the documents made by an account whose e-mail or name has the
//   text. The list of accounts used to be the first 50 GoTrue sends (`auth.admin.listUsers()` with no page size), so an
//   uploader past the 50th account could never be found.
//
// The test makes 55 accounts of its own ("r7-uploader-NN@example.test", named "R7 Uploader NN"), a document for the first
// and the last of them, and removes them all in beforeAll and afterAll. The seed has fewer than 50 accounts, so with the
// 55 there are more than one page of accounts whichever way the list is sorted: one of the two uploaders is past the 50th.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PASSWORD } from "../seed/ids.mjs";
import { stack, supabase } from "../support/api";
import {
  call,
  expectSeedUnchanged,
  insertDocument,
  seedState,
  sweepConsent,
} from "./consent-helpers";

const COUNT = 55;
const email = (n: number) =>
  `r7-uploader-${String(n).padStart(2, "0")}@example.test`;
const service = () => ({
  token: stack().serviceKey,
  key: stack().serviceKey,
});

async function allAccounts() {
  const r = await supabase("/auth/v1/admin/users?per_page=1000", service());
  expect(r.status, r.text).toBe(200);
  return r.json.users as Array<{ id: string; email: string }>;
}
async function removeUploaders() {
  await sweepConsent(); // the documents first: they point at the accounts
  for (const u of await allAccounts())
    if (u.email.startsWith("r7-uploader-"))
      await supabase(`/auth/v1/admin/users/${u.id}`, {
        ...service(),
        method: "DELETE",
      });
}

let seeded: Awaited<ReturnType<typeof seedState>>;
let accountsBefore: number;
let docFirst: string;
let docLast: string;
beforeAll(async () => {
  await removeUploaders();
  seeded = await seedState();
  accountsBefore = (await allAccounts()).length;
  const ids: string[] = [];
  for (let n = 1; n <= COUNT; n++) {
    const made = await supabase("/auth/v1/admin/users", {
      ...service(),
      method: "POST",
      body: {
        email: email(n),
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { name: `R7 Uploader ${String(n).padStart(2, "0")}` },
      },
    });
    expect(made.status, made.text).toBeLessThan(300);
    ids.push(made.json.id);
  }
  expect((await allAccounts()).length).toBe(accountsBefore + COUNT);
  expect(accountsBefore + COUNT).toBeGreaterThan(50);
  docFirst = (
    await insertDocument({ file_name: "R7 first.pdf", uploaded_by: ids[0] })
  ).id;
  docLast = (
    await insertDocument({
      file_name: "R7 last.pdf",
      uploaded_by: ids[COUNT - 1],
    })
  ).id;
}, 120_000);
afterAll(async () => {
  await removeUploaders();
  await expectSeedUnchanged(seeded);
  expect((await allAccounts()).length).toBe(accountsBefore);
}, 120_000);

const search = async (text: string) => {
  const r = await call(
    "admin",
    `/api/consent/documents?${new URLSearchParams({ search: text, limit: "100" })}`
  );
  expect(r.status, text).toBe(200);
  return r.json.documents.map((d: any) => d.id).sort();
};

describe("the documents search by uploader, past 50 accounts", () => {
  it("finds the documents of the first and of the last account made, by e-mail and by name, and of both by what they share", async () => {
    expect(await search(email(1))).toEqual([docFirst]);
    expect(await search(email(COUNT))).toEqual([docLast]);
    expect(await search("R7 Uploader 01")).toEqual([docFirst]);
    expect(await search(`R7 Uploader ${COUNT}`)).toEqual([docLast]);
    expect(await search("r7-uploader-")).toEqual([docFirst, docLast].sort());
    expect(await search("no-such-uploader-anywhere")).toEqual([]);
  });
});
