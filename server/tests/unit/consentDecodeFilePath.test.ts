// The browser's `decodeFilePath` (client/src/pages/Consent/decodeFilePath.ts): the one copy the signing page, the onboarding
// page, the record detail page and the template page share (R-7b step 7). A stored file path can carry the HTML entities the
// server's input cleaning wrote; the page decodes them before it asks storage for a signed link. The server has its own
// `decodeStoragePath` (consent.helpers.ts), a different function: it decodes every entity, and the browser's only these six.
import { describe, expect, it } from "vitest";
import { decodeFilePath } from "../../../client/src/pages/Consent/decodeFilePath";

describe("decodeFilePath", () => {
  it("leaves an ordinary path as it is", () => {
    expect(decodeFilePath("")).toBe("");
    expect(decodeFilePath("originals/test-consent.pdf")).toBe(
      "originals/test-consent.pdf"
    );
  });

  it("decodes the entities a slash, a backslash, &, <, > and a quote were written as", () => {
    expect(decodeFilePath("originals&#x2F;test-consent.pdf")).toBe(
      "originals/test-consent.pdf"
    );
    expect(decodeFilePath("a&#x5C;b.pdf")).toBe("a\\b.pdf");
    expect(decodeFilePath("a&amp;b.pdf")).toBe("a&b.pdf");
    expect(decodeFilePath("&lt;a&gt;.pdf")).toBe("<a>.pdf");
    expect(decodeFilePath("say &quot;hi&quot;.pdf")).toBe('say "hi".pdf');
  });

  it("decodes every occurrence, once: an entity written as text stays that text", () => {
    expect(decodeFilePath("a&#x2F;b&#x2F;c.pdf")).toBe("a/b/c.pdf");
    expect(decodeFilePath("a&amp;#x2F;b")).toBe("a&#x2F;b");
  });

  it("leaves other entities alone", () => {
    expect(decodeFilePath("a&#39;b&nbsp;c.pdf")).toBe("a&#39;b&nbsp;c.pdf");
  });
});
