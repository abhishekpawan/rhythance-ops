// R-9b step 4 (inbox 179): the two changes of paging the jobseeker list, the SIN list and the drafts list make, written once.
import { describe, expect, it } from "vitest";
import { createPagingHandlers } from "../../../client/src/pages/JobseekerManagement/jobseekerPaging";

describe("createPagingHandlers (the jobseeker list, the SIN list and the drafts list)", () => {
  const run = () => {
    let state = { page: 3, limit: 10, other: "kept" };
    const set = (f: (p: typeof state) => typeof state) => {
      state = f(state);
    };
    return { handlers: createPagingHandlers(set as any), get: () => state };
  };
  it("another page changes only the page; another size goes back to page 1", () => {
    const a = run();
    a.handlers.handlePageChange(5);
    expect(a.get()).toEqual({ page: 5, limit: 10, other: "kept" });
    a.handlers.handleLimitChange(25);
    expect(a.get()).toEqual({ page: 1, limit: 25, other: "kept" });
  });
});
