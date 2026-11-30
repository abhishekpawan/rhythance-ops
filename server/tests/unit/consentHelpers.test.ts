// The consent route's pure helpers (services/consent.helpers.ts, moved out of routes/consent.ts by R-7s): every branch,
// with today's answers, the odd ones included (marked "odd"). A case that changes here changes what the consent screens
// or the signing page receive: stop and ask. The file imports nothing that reaches Supabase, so it needs no fake values.
import { describe, expect, it } from "vitest";
import {
  convertObjectToCamelCase,
  decodeStoragePath,
  formatConsentDateForTemplate,
  generateConsentToken,
  hasUserMetadataRole,
  parseAutofillFields,
  parseAutofillFieldType,
  parseConsentMode,
  sanitizeFileBaseName,
  snakeToCamelCase,
} from "../../src/services/consent.helpers.js";

type User = Parameters<typeof hasUserMetadataRole>[0];
const user = (metadata: Record<string, unknown> | undefined) =>
  ({ user_metadata: metadata }) as unknown as User;

describe("hasUserMetadataRole", () => {
  it("is false without a user, without metadata, or without a role list", () => {
    expect(hasUserMetadataRole(undefined, "superadmin")).toBe(false);
    expect(hasUserMetadataRole(user(undefined), "superadmin")).toBe(false);
    expect(hasUserMetadataRole(user({}), "superadmin")).toBe(false);
  });

  it("is false when user_role is not an array (a single string is not read)", () => {
    expect(
      hasUserMetadataRole(user({ user_role: "superadmin" }), "superadmin")
    ).toBe(false);
    expect(
      hasUserMetadataRole(
        user({ user_role: { 0: "superadmin" } }),
        "superadmin"
      )
    ).toBe(false);
    expect(hasUserMetadataRole(user({ user_role: null }), "superadmin")).toBe(
      false
    );
  });

  it("is true when the list holds the role as a string, alone or among others", () => {
    expect(
      hasUserMetadataRole(user({ user_role: ["superadmin"] }), "superadmin")
    ).toBe(true);
    expect(
      hasUserMetadataRole(
        user({ user_role: ["admin", "superadmin"] }),
        "superadmin"
      )
    ).toBe(true);
  });

  it("is false when the list does not hold it, is empty, or matches only by case or type", () => {
    expect(
      hasUserMetadataRole(
        user({ user_role: ["admin", "recruiter"] }),
        "superadmin"
      )
    ).toBe(false);
    expect(hasUserMetadataRole(user({ user_role: [] }), "superadmin")).toBe(
      false
    );
    expect(
      hasUserMetadataRole(user({ user_role: ["SuperAdmin"] }), "superadmin")
    ).toBe(false);
    expect(
      hasUserMetadataRole(
        user({ user_role: [1, null, { r: "superadmin" }] }),
        "superadmin"
      )
    ).toBe(false);
  });
});

describe("snakeToCamelCase", () => {
  it("turns an underscore and the lower-case letter after it into the capital", () => {
    expect(snakeToCamelCase("file_name")).toBe("fileName");
    expect(snakeToCamelCase("consent_template_id")).toBe("consentTemplateId");
    expect(snakeToCamelCase("a_b_c")).toBe("aBC");
  });

  it("leaves a name without a lower-case letter after an underscore as it is", () => {
    expect(snakeToCamelCase("")).toBe("");
    expect(snakeToCamelCase("name")).toBe("name");
    expect(snakeToCamelCase("alreadyCamel")).toBe("alreadyCamel");
    expect(snakeToCamelCase("trailing_")).toBe("trailing_");
    expect(snakeToCamelCase("a_1")).toBe("a_1");
    expect(snakeToCamelCase("a_B")).toBe("a_B");
  });

  it("odd: a leading underscore is dropped and capitalises, a doubled one keeps the first", () => {
    expect(snakeToCamelCase("_id")).toBe("Id");
    expect(snakeToCamelCase("a__b")).toBe("a_B");
  });
});

describe("convertObjectToCamelCase", () => {
  it("returns null, undefined and plain values as they are", () => {
    expect(convertObjectToCamelCase(null)).toBeNull();
    expect(convertObjectToCamelCase(undefined)).toBeUndefined();
    expect(convertObjectToCamelCase("a_b")).toBe("a_b");
    expect(convertObjectToCamelCase(7)).toBe(7);
    expect(convertObjectToCamelCase(false)).toBe(false);
  });

  it("changes the keys of an object, never its values", () => {
    expect(
      convertObjectToCamelCase({
        file_name: "my_file.pdf",
        is_active: true,
        uploaded_by: null,
      })
    ).toEqual({ fileName: "my_file.pdf", isActive: true, uploadedBy: null });
  });

  it("goes into nested objects and into arrays, at any depth", () => {
    const converted = convertObjectToCamelCase({
      consent_template: {
        template_name: "T",
        field_mappings: [{ x_pct: 0.5 }, { x_pct: 0.1 }],
      },
      records: [{ entity_name: "A", nested: [[{ deep_key: 1 }]] }],
      tags: ["a_b", "c_d"],
    });
    expect(converted).toEqual({
      consentTemplate: {
        templateName: "T",
        fieldMappings: [{ xPct: 0.5 }, { xPct: 0.1 }],
      },
      records: [{ entityName: "A", nested: [[{ deepKey: 1 }]] }],
      tags: ["a_b", "c_d"],
    });
  });

  it("keeps keys that are already camel case or have no underscore", () => {
    expect(convertObjectToCamelCase({ id: "1", alreadyCamel: 2 })).toEqual({
      id: "1",
      alreadyCamel: 2,
    });
  });

  it("returns an empty array and an empty object as they are", () => {
    expect(convertObjectToCamelCase([])).toEqual([]);
    expect(convertObjectToCamelCase({})).toEqual({});
  });

  it("does not change the object it is given", () => {
    const original = { file_name: "a", inner_obj: { in_key: 1 } };
    convertObjectToCamelCase(original);
    expect(original).toEqual({ file_name: "a", inner_obj: { in_key: 1 } });
  });

  it("odd: a Date (an object with no own keys) becomes an empty object", () => {
    expect(
      convertObjectToCamelCase({ sent_at: new Date("2026-03-05T10:20:30Z") })
    ).toEqual({ sentAt: {} });
  });
});

describe("generateConsentToken", () => {
  it("is 64 lower-case hex characters (32 random bytes)", () => {
    expect(generateConsentToken()).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is different every time", () => {
    const tokens = new Set(
      Array.from({ length: 20 }, () => generateConsentToken())
    );
    expect(tokens.size).toBe(20);
  });
});

describe("decodeStoragePath", () => {
  it("leaves an ordinary path as it is", () => {
    expect(decodeStoragePath("")).toBe("");
    expect(decodeStoragePath("templates/abc/file.pdf")).toBe(
      "templates/abc/file.pdf"
    );
  });

  it("decodes the entities the input sanitiser writes for a slash and a backslash", () => {
    expect(decodeStoragePath("templates&#x2F;abc&#x2F;file.pdf")).toBe(
      "templates/abc/file.pdf"
    );
    expect(decodeStoragePath("a&#x5C;b.pdf")).toBe("a\\b.pdf");
  });

  it("decodes other HTML entities too", () => {
    expect(decodeStoragePath("a&amp;b.pdf")).toBe("a&b.pdf");
    expect(decodeStoragePath("&lt;x&gt;&quot;y&quot;")).toBe('<x>"y"');
  });

  it("odd: a path encoded twice is decoded twice (the slash and backslash rules run after the decode)", () => {
    expect(decodeStoragePath("a&amp;#x2F;b")).toBe("a/b");
    expect(decodeStoragePath("a&amp;#x5C;b")).toBe("a\\b");
  });
});

describe("sanitizeFileBaseName", () => {
  it("drops the last extension and keeps letters, digits, underscore and hyphen", () => {
    expect(sanitizeFileBaseName("Consent-Form_v2.pdf")).toBe("Consent-Form_v2");
    expect(sanitizeFileBaseName("readme")).toBe("readme");
  });

  it("turns every run of other characters into one underscore, and trims the ends", () => {
    expect(sanitizeFileBaseName("my file (1).docx")).toBe("my_file_1");
    expect(sanitizeFileBaseName("a   b")).toBe("a_b");
    expect(sanitizeFileBaseName("__a__b__.pdf")).toBe("a_b");
    expect(sanitizeFileBaseName("(draft) .pdf")).toBe("draft");
  });

  it("drops only the last extension; an earlier dot becomes an underscore", () => {
    expect(sanitizeFileBaseName("a.tar.gz")).toBe("a_tar");
    expect(sanitizeFileBaseName("v1.2.pdf")).toBe("v1_2");
  });

  it("treats a slash as any other character", () => {
    expect(sanitizeFileBaseName("dir/sub/file.pdf")).toBe("dir_sub_file");
  });

  it("falls back to consent_document when nothing is left", () => {
    expect(sanitizeFileBaseName("")).toBe("consent_document");
    expect(sanitizeFileBaseName(".pdf")).toBe("consent_document");
    expect(sanitizeFileBaseName("...")).toBe("consent_document");
    expect(sanitizeFileBaseName("___.pdf")).toBe("consent_document");
  });

  it("odd: letters outside a to z are not kept (accents, other scripts)", () => {
    expect(sanitizeFileBaseName("résumé.pdf")).toBe("r_sum");
    expect(sanitizeFileBaseName("同意書.pdf")).toBe("consent_document");
  });
});

describe("formatConsentDateForTemplate", () => {
  it("writes the UTC calendar date of a timestamp as YYYY-MM-DD", () => {
    expect(formatConsentDateForTemplate("2026-03-05T10:20:30.000Z")).toBe(
      "2026-03-05"
    );
    expect(formatConsentDateForTemplate("2026-12-31T23:59:59Z")).toBe(
      "2026-12-31"
    );
    expect(formatConsentDateForTemplate("2026-03-05")).toBe("2026-03-05");
  });

  it("odd: the date is the UTC one, not the Toronto one (a signature at 8 pm Toronto is the next day)", () => {
    expect(formatConsentDateForTemplate("2026-03-05T20:00:00-05:00")).toBe(
      "2026-03-06"
    );
    expect(formatConsentDateForTemplate("2026-03-05T00:30:00+02:00")).toBe(
      "2026-03-04"
    );
  });

  it("returns text that is not a date as it is", () => {
    expect(formatConsentDateForTemplate("")).toBe("");
    expect(formatConsentDateForTemplate("not a date")).toBe("not a date");
    expect(formatConsentDateForTemplate("2026-13-45")).toBe("2026-13-45");
  });
});

describe("parseConsentMode", () => {
  it("is standard when nothing is given", () => {
    expect(parseConsentMode(undefined)).toBe("standard");
    expect(parseConsentMode(null)).toBe("standard");
    expect(parseConsentMode("")).toBe("standard");
  });

  it("accepts the two modes", () => {
    expect(parseConsentMode("standard")).toBe("standard");
    expect(parseConsentMode("autofill")).toBe("autofill");
  });

  it("refuses anything else, with one message", () => {
    const message = 'Invalid consent mode. Expected "standard" or "autofill".';
    for (const value of [
      "Standard",
      "AUTOFILL",
      "auto-fill",
      " standard",
      "other",
      0,
      false,
      true,
      {},
      [],
    ]) {
      expect(() => parseConsentMode(value)).toThrow(message);
    }
  });
});

describe("parseAutofillFieldType", () => {
  it("accepts the two field types", () => {
    expect(parseAutofillFieldType("consentedName")).toBe("consentedName");
    expect(parseAutofillFieldType("consentDate")).toBe("consentDate");
  });

  it("refuses anything else, with one message", () => {
    const message =
      "Template fields must include only Full Name and Consent Date.";
    for (const value of [
      undefined,
      null,
      "",
      "name",
      "ConsentedName",
      "consentdate",
      1,
      {},
    ]) {
      expect(() => parseAutofillFieldType(value)).toThrow(message);
    }
  });
});

describe("parseAutofillFields", () => {
  const name = { fieldType: "consentedName", page: 1, xPct: 0.1, yPct: 0.2 };
  const date = { fieldType: "consentDate", page: 1, xPct: 0.5, yPct: 0.6 };
  const withName = (patch: Record<string, unknown>) => [
    { ...name, ...patch },
    date,
  ];

  describe("what it refuses", () => {
    it("something that is not an array", () => {
      for (const value of [undefined, null, "fields", 3, {}, { length: 2 }]) {
        expect(() => parseAutofillFields(value)).toThrow(
          "Auto-fill mode requires template field setup."
        );
      }
    });

    it("an empty array", () => {
      expect(() => parseAutofillFields([])).toThrow(
        "Template setup must include at least one field."
      );
      expect(() =>
        parseAutofillFields([], { requireBothTypes: false })
      ).toThrow("Template setup must include at least one field.");
    });

    it("an entry that is not an object", () => {
      for (const entry of [null, undefined, "x", 5, false]) {
        expect(() => parseAutofillFields([name, entry])).toThrow(
          "Template fields are invalid."
        );
      }
    });

    it("an entry with no valid type, reading fieldType first and key only when fieldType is null or missing", () => {
      const message =
        "Template fields must include only Full Name and Consent Date.";
      expect(() =>
        parseAutofillFields([{ page: 1, xPct: 0, yPct: 0 }])
      ).toThrow(message);
      expect(() =>
        parseAutofillFields(withName({ fieldType: "other" }))
      ).toThrow(message);
      expect(() => parseAutofillFields(withName({ fieldType: "" }))).toThrow(
        message
      );
      expect(() =>
        parseAutofillFields(
          withName({ fieldType: "other", key: "consentedName" })
        )
      ).toThrow(message);
    });

    it("a page that is not a whole number of 1 or more", () => {
      for (const page of [0, -1, 1.5, "abc", undefined, NaN, Infinity]) {
        expect(() => parseAutofillFields(withName({ page }))).toThrow(
          "Template field coordinates are invalid."
        );
      }
    });

    it("a position outside 0 to 1 or that is not a number", () => {
      for (const xPct of [-0.01, 1.01, 2, "left", undefined, NaN, Infinity]) {
        expect(() => parseAutofillFields(withName({ xPct }))).toThrow(
          "Template field coordinates are invalid."
        );
      }
      for (const yPct of [-0.01, 1.01, 2, "top", undefined, NaN, -Infinity]) {
        expect(() => parseAutofillFields(withName({ yPct }))).toThrow(
          "Template field coordinates are invalid."
        );
      }
    });

    it("a size under 6, over 72, or that is not a number", () => {
      for (const size of [5.99, 0, -1, 72.01, 100, "big", NaN, Infinity]) {
        expect(() => parseAutofillFields(withName({ size }))).toThrow(
          "Template field coordinates are invalid."
        );
      }
    });

    it("the type before the coordinates, and the first bad entry before the later ones", () => {
      expect(() =>
        parseAutofillFields([{ fieldType: "other", page: 0, xPct: 9, yPct: 9 }])
      ).toThrow(
        "Template fields must include only Full Name and Consent Date."
      );
      expect(() =>
        parseAutofillFields([
          { ...name, page: 0 },
          { fieldType: "other", page: 1, xPct: 0, yPct: 0 },
        ])
      ).toThrow("Template field coordinates are invalid.");
    });

    it("a setup without both types, unless the caller says it may", () => {
      const both =
        "Template setup must include both Full Name and Consent Date fields.";
      expect(() => parseAutofillFields([name])).toThrow(both);
      expect(() => parseAutofillFields([date])).toThrow(both);
      expect(() => parseAutofillFields([name, name])).toThrow(both);
      expect(() => parseAutofillFields([name], {})).toThrow(both);
      expect(() =>
        parseAutofillFields([name], { requireBothTypes: true })
      ).toThrow(both);
      expect(() =>
        parseAutofillFields([name], { requireBothTypes: undefined })
      ).toThrow(both);
    });
  });

  describe("what it accepts", () => {
    it("a name field and a date field, as the entries it builds", () => {
      expect(parseAutofillFields([name, date])).toEqual([
        {
          id: "field_1",
          fieldType: "consentedName",
          label: undefined,
          page: 1,
          xPct: 0.1,
          yPct: 0.2,
          size: 14,
        },
        {
          id: "field_2",
          fieldType: "consentDate",
          label: undefined,
          page: 1,
          xPct: 0.5,
          yPct: 0.6,
          size: 14,
        },
      ]);
    });

    it("one type, or a repeated one, when both are not required", () => {
      expect(
        parseAutofillFields([name], { requireBothTypes: false })
      ).toHaveLength(1);
      expect(
        parseAutofillFields([date, date], { requireBothTypes: false })
      ).toHaveLength(2);
    });

    it("builds only the seven keys, whatever else the entry carries", () => {
      const [first] = parseAutofillFields(
        [{ ...name, label: "Name", extra: "x", key: "consentDate" }, date],
        { requireBothTypes: false }
      );
      expect(Object.keys(first).sort()).toEqual(
        ["fieldType", "id", "label", "page", "size", "xPct", "yPct"].sort()
      );
      expect(first.fieldType).toBe("consentedName");
    });

    it("reads the type from key when fieldType is missing or null", () => {
      const keyed = { page: 1, xPct: 0, yPct: 0 };
      expect(
        parseAutofillFields([
          { ...keyed, key: "consentedName" },
          { ...keyed, key: "consentDate", fieldType: null },
        ]).map((field) => field.fieldType)
      ).toEqual(["consentedName", "consentDate"]);
    });

    it("keeps the end values: page 1, positions 0 and 1, sizes 6 and 72", () => {
      expect(
        parseAutofillFields([
          { ...name, page: 1, xPct: 0, yPct: 0, size: 6 },
          { ...date, page: 3, xPct: 1, yPct: 1, size: 72 },
        ]).map(({ page, xPct, yPct, size }) => [page, xPct, yPct, size])
      ).toEqual([
        [1, 0, 0, 6],
        [3, 1, 1, 72],
      ]);
    });

    it("reads numbers sent as text", () => {
      const [first] = parseAutofillFields(
        [
          {
            fieldType: "consentedName",
            page: "2",
            xPct: "0.25",
            yPct: "0.75",
            size: "20",
          },
        ],
        { requireBothTypes: false }
      );
      expect(first).toMatchObject({
        page: 2,
        xPct: 0.25,
        yPct: 0.75,
        size: 20,
      });
    });

    it("defaults the size to 14 only when it is missing", () => {
      expect(parseAutofillFields(withName({ size: undefined }))[0].size).toBe(
        14
      );
      expect(parseAutofillFields(withName({}))[0].size).toBe(14);
    });

    it("odd: null, an empty string and false count as 0 for a position (and null as 0 for a size, which is refused)", () => {
      for (const zero of [null, "", false]) {
        const [first] = parseAutofillFields(
          withName({ xPct: zero, yPct: zero })
        );
        expect([first.xPct, first.yPct]).toEqual([0, 0]);
      }
      expect(() => parseAutofillFields(withName({ size: null }))).toThrow(
        "Template field coordinates are invalid."
      );
    });

    it("odd: true counts as page 1 and as the position 1", () => {
      const [first] = parseAutofillFields(withName({ page: true, xPct: true }));
      expect([first.page, first.xPct]).toEqual([1, 1]);
    });

    it("uses the given id trimmed, and field_<position> for a missing, blank or non-text id", () => {
      const ids = parseAutofillFields(
        [
          { ...name, id: "  my-field  " },
          { ...date, id: "   " },
          { ...name, id: 7 },
          { ...date, id: "" },
          { ...name },
        ],
        { requireBothTypes: false }
      ).map((field) => field.id);
      expect(ids).toEqual([
        "my-field",
        "field_2",
        "field_3",
        "field_4",
        "field_5",
      ]);
    });

    it("keeps a text label as it is (not trimmed) and drops any other kind", () => {
      const labels = parseAutofillFields(
        [
          { ...name, label: " Full Name " },
          { ...date, label: "" },
          { ...name, label: 5 },
          { ...date, label: null },
        ],
        { requireBothTypes: false }
      ).map((field) => field.label);
      expect(labels).toEqual([" Full Name ", "", undefined, undefined]);
    });

    it("keeps the order of the entries", () => {
      expect(
        parseAutofillFields([date, name]).map((field) => field.fieldType)
      ).toEqual(["consentDate", "consentedName"]);
    });
  });
});
