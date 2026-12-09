// API pins for what the Position Matching screen reads besides the positions routes (R-8, recorded on the code as it is,
// before the split):
//   GET /api/jobseekers/position-candidates/:positionId   the candidates ranked against one position
//
// It calls the database function `find_matching_candidates`, which ranks verified jobseekers by the distance between
// the position's embedding and each profile's. In production the embeddings are made by a queue and an edge function
// that the test database leaves out on purpose (nothing may call a vendor), so the seed has none. These pins write
// small synthetic vectors straight into the two columns for the length of the file and put them back (a position and
// four profiles); the vendor call itself is not reached and cannot be pinned here. What the function does with a
// position without a vector, with the dates (busy or free) and with its filters is pinned as it is.
//
// `isAdminOrRecruiter`: all eight staff accounts; a jobseeker gets 403.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matrix, noTokenAnswers, pin, STAFF_ROLES } from "./module-helpers";
import {
  ask,
  assign,
  jobseekerId,
  makePosition,
  NO_SUCH_ID,
  patch,
  sweepPositions,
  vectorOf,
} from "./position-helpers";

const DIR = "api-positions-candidates";

// The database computes `similarityScore` in floating point, and its last digits depend on the processor (the Mac's
// ARM and the CI runner's x86 differ from the 7th significant digit). Pinned to 4 significant digits, which still
// tells every candidate apart; the order of the candidates is pinned exactly.
const roundScores = (value: unknown) =>
  JSON.parse(
    JSON.stringify(value, (key, v) =>
      key === "similarityScore" && typeof v === "number"
        ? Number(v.toPrecision(4))
        : v
    )
  );
const pinRanked = (n: number, name: string, value: unknown) =>
  pin(DIR, n, name, roundScores(value));
const PROFILES = [41, 42, 43, 44, 45].map(
  (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
);
const qs = (q: Record<string, string>) => new URLSearchParams(q).toString();
const path = (id: string, q: Record<string, string> = {}) =>
  `/api/jobseekers/position-candidates/${id}${Object.keys(q).length ? `?${qs(q)}` : ""}`;

let free: { id: string; title: string };
let noVector: { id: string };

beforeAll(async () => {
  await sweepPositions();
  // a position in 2028 (nobody is busy then) with a vector, and one without
  free = (await makePosition("admin", "match", {
    startDate: "2028-01-03",
    endDate: "2028-06-30",
    numberOfPositions: 3,
  })) as any;
  noVector = (await makePosition("admin", "novec", {
    startDate: "2028-01-03",
    endDate: "2028-06-30",
  })) as any;
  await patch("positions", free.id, { job_embedding: vectorOf(0) });
  // four verified profiles (the fifth is pending and never listed), each pointing a little differently
  for (const [i, id] of PROFILES.entries())
    await patch("jobseeker_profiles", id, { bio_embedding: vectorOf(i) });
});
afterAll(async () => {
  for (const id of PROFILES)
    await patch("jobseeker_profiles", id, { bio_embedding: null });
  await sweepPositions();
});

describe("GET /api/jobseekers/position-candidates/:positionId", () => {
  it("every staff account gets the same ranking; a jobseeker, no token and a bad token are refused", async () => {
    const out = await matrix(path(free.id), STAFF_ROLES, { fixedClock: true });
    expect(out.refused.jobseeker.status).toBe(403);
    const answer = out.answer as { answer: { candidates: unknown[] } };
    expect(answer.answer.candidates.length).toBe(4);
    await pinRanked(1, "the ranking for every role", {
      ...out,
      ...(await noTokenAnswers(path(free.id))),
    });
  });

  it("a position with no vector, a position nobody has and something that is not an id", async () => {
    await pinRanked(2, "what has nothing to rank", {
      "a position without a vector": await ask(path(noVector.id)),
      "a position nobody has": await ask(path(NO_SUCH_ID)),
      "not an id": await ask(path("not-an-id")),
    });
  });

  it("busy and free: a jobseeker with an assignment overlapping the dates is listed as unavailable; onlyAvailable leaves them out", async () => {
    const out: Record<string, unknown> = {
      "everybody is free in 2028": await ask(
        path(free.id, { onlyAvailable: "true" })
      ),
    };
    const r = await assign("admin", free.id, jobseekerId("sin"), {
      sendEmail: false,
      startDate: "2028-02-01",
      endDate: "2028-03-31",
    });
    expect(r.status, r.text).toBe(200);
    out["one assigned inside the dates"] = await ask(path(free.id));
    out["only the available ones"] = await ask(
      path(free.id, { onlyAvailable: "true" })
    );
    out["onlyAvailable that is not true"] = await ask(
      path(free.id, { onlyAvailable: "yes" })
    );
    await pinRanked(3, "busy and free", out);
  });

  it("the filters: experience, availability, weekend, city, province, and the in-memory search over name, e-mail, phone, experience and bio (three letters or more)", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["experience", { experienceFilter: "3 years" }],
      ["experience all", { experienceFilter: "all" }],
      ["availability", { availabilityFilter: "Weekdays" }],
      ["weekend availability yes", { weekendAvailabilityFilter: "true" }],
      ["weekend availability no", { weekendAvailabilityFilter: "false" }],
      ["city", { cityFilter: "Toronto" }],
      ["city in capitals", { cityFilter: "TORONTO" }],
      ["city of one letter is ignored", { cityFilter: "T" }],
      ["province", { provinceFilter: "qc" }],
      ["search: a name", { search: "cashman" }],
      ["search: an e-mail", { search: "hybrid@example" }],
      ["search: a phone number", { search: "5550114" }],
      ["search: the bio", { search: "warehouse experience" }],
      ["search of two letters is ignored", { search: "sa" }],
      ["name filter", { nameFilter: "corporate" }],
      ["email filter", { emailFilter: "cash" }],
      ["phone filter", { phoneFilter: "0112" }],
      ["nothing matches", { search: "zzzz" }],
      ["a filter and the search", { cityFilter: "Toronto", search: "hana" }],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) out[name] = await ask(path(free.id, q));
    await pinRanked(4, "filters", out);
  });

  it("paging: pages of two, past the end, and the values the server does not guard; the sort parameters are echoed and not used", async () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["page 1 of 2", { limit: "2" }],
      ["page 2 of 2", { limit: "2", page: "2" }],
      ["past the end", { limit: "2", page: "5" }],
      ["page 0", { page: "0", limit: "2" }],
      ["a negative page", { page: "-1", limit: "2" }],
      ["limit 0", { limit: "0" }],
      ["limit not a number", { limit: "abc" }],
      [
        "sortBy name, ascending (echoed, the order does not change)",
        { sortBy: "name", sortOrder: "asc" },
      ],
    ];
    const out: Record<string, unknown> = {};
    for (const [name, q] of cases) out[name] = await ask(path(free.id, q));
    await pinRanked(5, "paging and sort", out);
  });
});
