// R-9: the Create / Edit Profile form's checks (`client/src/pages/JobseekerProfile/profileSchemas.ts`): the whole-form
// schema `createFormSchema` (ordinary rules and the lighter rules of the flag jobseeker_profile_godspeed_rules) and the
// four step schemas. The expected values are today's answers, odd ones included (the work permit message under the
// documents field is the "work permit UCI required" text; the phone rule has its own English message).
import { describe, expect, it } from "vitest";
import {
  createFormSchema,
  getAddressQualificationsSchema,
  getCompensationSchema,
  getDocumentUploadSchema,
  getPersonalInfoSchema,
} from "../../../client/src/pages/JobseekerProfile/profileSchemas";

// every message is its own key, so a test reads "which rule fired"
const messages = new Proxy({} as Record<string, string>, {
  get: (_t, key) => String(key),
});

const doc = (documentType: string, over: Record<string, unknown> = {}) => ({
  documentType,
  documentPath: `r9/${documentType}.pdf`,
  documentFileName: `${documentType}.pdf`,
  ...over,
});

const bio = "R9 synthetic profile text. ".repeat(5).trim(); // 134 characters

const valid = () => ({
  firstName: "Sam",
  lastName: "Sinclair",
  dob: "1990-01-15",
  email: "sam@example.test",
  billingEmail: "",
  mobile: "+1 555 555 0111",
  licenseNumber: "S1234-56789-01234",
  passportNumber: "",
  sinNumber: "130692544",
  street: "11 Test Crescent",
  city: "Toronto",
  province: "ON",
  postalCode: "M4B 1B3",
  workPreference: "Warehouse work, days",
  bio,
  licenseType: "G",
  experience: "3 years",
  manualDriving: "Yes",
  availability: "Full-Time",
  weekendAvailability: false,
  payrateType: "Hourly",
  billRate: "35",
  payRate: "20",
  paymentMethod: "SIN-Direct Deposit",
  documents: [doc("sin"), doc("government_id")],
});

const issues = (schema: { safeParse: (d: unknown) => any }, data: unknown) => {
  const r = schema.safeParse(data);
  return r.success
    ? []
    : r.error.issues.map((i: any) => `${i.path.join(".")}: ${i.message}`);
};

const full = (over: Record<string, unknown> = {}, light = false) =>
  issues(createFormSchema(messages, light), { ...valid(), ...over });

describe("createFormSchema, the ordinary rules", () => {
  it("accepts a complete profile", () => {
    expect(full()).toEqual([]);
  });

  it("names the rule for each required field", () => {
    expect(full({ firstName: "" })).toEqual(["firstName: firstNameRequired"]);
    expect(full({ lastName: "" })).toEqual(["lastName: lastNameRequired"]);
    expect(full({ dob: "" })).toEqual(["dob: dobRequired"]);
    expect(full({ email: "not an e-mail" })).toEqual(["email: emailInvalid"]);
    expect(full({ billingEmail: "nope" })).toEqual([
      "billingEmail: emailInvalid",
    ]);
    expect(full({ billingEmail: "ok@example.test" })).toEqual([]);
    expect(full({ mobile: "" }).sort()).toEqual([
      "mobile: Invalid phone number format",
      "mobile: mobileRequired",
    ]);
    expect(full({ sinNumber: "" })).toEqual(["sinNumber: sinNumberRequired"]);
    expect(full({ street: "" })).toEqual(["street: streetRequired"]);
    expect(full({ city: "" })).toEqual(["city: cityRequired"]);
    expect(full({ province: "" })).toEqual(["province: provinceRequired"]);
    expect(full({ postalCode: "" })).toEqual([
      "postalCode: postalCodeRequired",
    ]);
    expect(full({ licenseType: "" })).toEqual([
      "licenseType: licenseTypeRequired",
    ]);
    expect(full({ experience: "" })).toEqual([
      "experience: experienceRequired",
    ]);
  });

  it("the phone number may hold digits, plus, dash, brackets and spaces only", () => {
    expect(full({ mobile: "+1 (555) 555-0111" })).toEqual([]);
    expect(full({ mobile: "555.555.0111" })).toEqual([
      "mobile: Invalid phone number format",
    ]);
    expect(full({ mobile: "call me" })).toEqual([
      "mobile: Invalid phone number format",
    ]);
  });

  it("the work preference needs 10 characters and the bio 100 to 500", () => {
    expect(full({ workPreference: "123456789" })).toEqual([
      "workPreference: workPreferenceRequired",
    ]);
    expect(full({ workPreference: "1234567890" })).toEqual([]);
    expect(full({ bio: "x".repeat(99) })).toEqual(["bio: bioRequired"]);
    expect(full({ bio: "x".repeat(100) })).toEqual([]);
    expect(full({ bio: "x".repeat(500) })).toEqual([]);
    expect(full({ bio: "x".repeat(501) })).toEqual(["bio: bioMaxLength"]);
  });

  it("a driver's licence or a passport is needed, either one", () => {
    expect(full({ licenseNumber: "", passportNumber: "" })).toEqual([
      "licenseNumber: licenseOrPassportRequired",
    ]);
    expect(full({ licenseNumber: "", passportNumber: "R9PASS" })).toEqual([]);
    expect(
      full({ licenseNumber: undefined, passportNumber: undefined })
    ).toEqual(["licenseNumber: licenseOrPassportRequired"]);
  });

  it("manual driving and availability are one of their words; the weekend flag defaults to false", () => {
    expect(full({ manualDriving: "Maybe" })).toHaveLength(1);
    expect(full({ availability: "Seasonal" })).toHaveLength(1);
    expect(full({ manualDriving: "NA", availability: "Part-Time" })).toEqual(
      []
    );
    const r = createFormSchema(messages).safeParse({
      ...valid(),
      weekendAvailability: undefined,
    });
    expect(r.success && r.data.weekendAvailability).toBe(false);
  });

  it("the documents: at least one, and the SIN one and the government ID one by type (a file or a stored path counts)", () => {
    expect(full({ documents: [] })).toEqual(
      expect.arrayContaining(["documents: atLeastOneDocumentRequired"])
    );
    expect(full({ documents: [doc("government_id")] })).toEqual([
      "documents: documentFileRequired",
    ]);
    expect(full({ documents: [doc("sin")] })).toEqual([
      "documents: documentFileRequired",
    ]);
    expect(
      full({ documents: [doc("other"), doc("sin"), doc("government_id")] })
    ).toEqual([]);
    // a document with neither a stored path nor a file
    expect(
      full({
        documents: [doc("sin", { documentPath: "" }), doc("government_id")],
      }).sort()
    ).toEqual(
      [
        "documents.0.documentFile: documentFileRequired",
        "documents: documentFileRequired",
      ].sort()
    );
    expect(
      full({
        documents: [doc("sin", { documentType: "" }), doc("government_id")],
      })
    ).toEqual(
      expect.arrayContaining(["documents.0.documentType: documentTypeRequired"])
    );
  });

  it("a real file is checked for size (2 MB) and type (pdf, jpeg, jpg, png)", () => {
    const file = (name: string, type: string, size: number) =>
      new File([new Uint8Array(size)], name, { type });
    const withFile = (f: File) =>
      full({
        documents: [
          { documentType: "sin", documentFile: f },
          doc("government_id"),
        ],
      });
    expect(withFile(file("a.pdf", "application/pdf", 1000))).toEqual([]);
    expect(withFile(file("a.png", "image/png", 2 * 1024 * 1024))).toEqual([]);
    expect(withFile(file("a.png", "image/png", 2 * 1024 * 1024 + 1))).toEqual([
      "documents.0.documentFile: maxFileSize",
    ]);
    expect(withFile(file("a.gif", "image/gif", 10))).toEqual([
      "documents.0.documentFile: onlyPdfFiles",
    ]);
    expect(withFile(file("a.txt", "text/plain", 10))).toEqual([
      "documents.0.documentFile: onlyPdfFiles",
    ]);
  });

  it("a SIN that starts with 9 (a temporary resident) needs a SIN expiry, a work permit UCI of 8 or 10 digits, its expiry and a work permit document", () => {
    const temp = {
      sinNumber: "900000001",
      sinExpiry: "2027-06-30",
      workPermitUci: "12345678",
      workPermitExpiry: "2027-06-30",
      documents: [doc("sin"), doc("government_id"), doc("work_permit")],
    };
    expect(full(temp)).toEqual([]);
    expect(full({ ...temp, sinExpiry: "" })).toEqual([
      "sinExpiry: sinExpiryRequired",
    ]);
    expect(full({ ...temp, workPermitUci: "" })).toEqual([
      "workPermitUci: workPermitUciRequired",
    ]);
    expect(full({ ...temp, workPermitUci: "1234567" })).toEqual([
      "workPermitUci: workPermitUciInvalid",
    ]);
    expect(full({ ...temp, workPermitUci: "1234567890" })).toEqual([]);
    expect(full({ ...temp, workPermitUci: "123456789" })).toEqual([
      "workPermitUci: workPermitUciInvalid",
    ]);
    expect(full({ ...temp, workPermitExpiry: "" })).toEqual([
      "workPermitExpiry: workPermitExpiryRequired",
    ]);
    expect(
      full({ ...temp, documents: [doc("sin"), doc("government_id")] })
    ).toEqual(["documents: workPermitUciRequired"]);
    // a SIN with leading spaces is checked with the spaces trimmed for the document rule but not for the others
    expect(
      full({
        ...temp,
        sinNumber: " 900000001",
        sinExpiry: "",
        workPermitExpiry: "",
      })
    ).toEqual([]);
  });

  it("a work permit UCI that is given is checked for any SIN, not only one that starts with 9", () => {
    expect(full({ workPermitUci: "12" })).toEqual([
      "workPermitUci: workPermitUciInvalid",
    ]);
    expect(full({ workPermitUci: "12345678" })).toEqual([]);
  });

  it("a hybrid payment method needs a positive hours cap; other methods ignore it", () => {
    for (const method of ["SIN and cash", "SIN and e-Transfer"]) {
      expect(full({ paymentMethod: method })).toEqual([
        "sinPayrollHoursCap: SIN payroll hours required",
      ]);
      expect(full({ paymentMethod: method, sinPayrollHoursCap: "0" })).toEqual([
        "sinPayrollHoursCap: SIN payroll hours required",
      ]);
      expect(full({ paymentMethod: method, sinPayrollHoursCap: "-3" })).toEqual(
        ["sinPayrollHoursCap: SIN payroll hours required"]
      );
      expect(
        full({ paymentMethod: method, sinPayrollHoursCap: "abc" })
      ).toEqual(["sinPayrollHoursCap: SIN payroll hours required"]);
      expect(
        full({ paymentMethod: method, sinPayrollHoursCap: " 20.5 " })
      ).toEqual([]);
    }
    expect(full({ paymentMethod: "Cash", sinPayrollHoursCap: "" })).toEqual([]);
  });

  it("the pay type is Hourly, Daily or Monthly; pay and bill rates are any text (the money is worked out elsewhere)", () => {
    expect(full({ payrateType: "Weekly" })).toHaveLength(1);
    expect(
      full({ payrateType: "Monthly", payRate: "abc", billRate: "" })
    ).toEqual([]);
  });
});

describe("createFormSchema, the lighter rules (flag jobseeker_profile_godspeed_rules)", () => {
  it("only the licence number, the names, the dates, the e-mail, the phone and one identity document are needed", () => {
    const light = {
      firstName: "Lee",
      lastName: "Light",
      dob: "1990-01-15",
      email: "lee@example.test",
      mobile: "555 0100",
      licenseNumber: "L123",
      documents: [doc("drivers_license")],
    };
    expect(issues(createFormSchema(messages, true), light)).toEqual([]);
    expect(
      issues(createFormSchema(messages, true), { ...light, licenseNumber: "" })
    ).toEqual(["licenseNumber: licenseNumberRequired"]);
    for (const type of ["passport", "government_id"])
      expect(
        issues(createFormSchema(messages, true), {
          ...light,
          documents: [doc(type)],
        })
      ).toEqual([]);
    expect(
      issues(createFormSchema(messages, true), {
        ...light,
        documents: [doc("sin")],
      })
    ).toEqual(["documents: dlOrPassportDocumentRequired"]);
    expect(issues(createFormSchema(messages, false), light)).not.toEqual([]);
    // a bio is optional but may not pass 500
    expect(
      issues(createFormSchema(messages, true), {
        ...light,
        bio: "x".repeat(501),
      })
    ).toEqual(["bio: bioMaxLength"]);
  });

  it("a SIN that starts with 9 still needs its work permit, UCI and dates under the lighter rules", () => {
    const base = {
      firstName: "Lee",
      lastName: "Light",
      dob: "1990-01-15",
      email: "lee@example.test",
      mobile: "555 0100",
      licenseNumber: "L123",
      sinNumber: "900000001",
      documents: [doc("drivers_license")],
    };
    expect(issues(createFormSchema(messages, true), base).sort()).toEqual(
      [
        "documents: workPermitUciRequired",
        "sinExpiry: sinExpiryRequired",
        "workPermitExpiry: workPermitExpiryRequired",
        "workPermitUci: workPermitUciRequired",
      ].sort()
    );
  });
});

describe("the step schemas", () => {
  it("personal info: the same name, e-mail and phone rules, SIN required, and the 9-rules on the step", () => {
    const personal = {
      firstName: "Sam",
      lastName: "Sinclair",
      dob: "1990-01-15",
      email: "sam@example.test",
      mobile: "+1 555 555 0111",
      licenseNumber: "L123",
      sinNumber: "130692544",
    };
    const schema = getPersonalInfoSchema(messages);
    expect(issues(schema, personal)).toEqual([]);
    expect(issues(schema, { ...personal, sinNumber: "" })).toEqual([
      "sinNumber: sinNumberRequired",
    ]);
    expect(issues(schema, { ...personal, licenseNumber: "" })).toEqual([
      "licenseNumber: licenseOrPassportRequired",
    ]);
    expect(
      issues(schema, { ...personal, sinNumber: "900000001" }).sort()
    ).toEqual(
      [
        "sinExpiry: sinExpiryRequired",
        "workPermitExpiry: workPermitExpiryRequired",
        "workPermitUci: workPermitUciRequired",
      ].sort()
    );
  });

  it("address and qualifications: the same required texts and enums", () => {
    const schema = getAddressQualificationsSchema(messages);
    const data = {
      street: "1 St",
      city: "Toronto",
      province: "ON",
      postalCode: "M5V 1A1",
      workPreference: "Warehouse work",
      bio,
      licenseType: "G",
      experience: "1 year",
      manualDriving: "NA",
      availability: "Part-Time",
    };
    expect(issues(schema, data)).toEqual([]);
    expect(issues(schema, { ...data, bio: "short" })).toEqual([
      "bio: bioRequired",
    ]);
    expect(issues(schema, { ...data, availability: "" })).toHaveLength(1);
  });

  it("compensation: everything is optional except the hours cap of a hybrid method", () => {
    const schema = getCompensationSchema();
    expect(issues(schema, {})).toEqual([]);
    expect(issues(schema, { paymentMethod: "SIN and cash" })).toEqual([
      "sinPayrollHoursCap: SIN payroll hours required",
    ]);
    expect(
      issues(schema, {
        paymentMethod: "SIN and e-Transfer",
        sinPayrollHoursCap: "12",
      })
    ).toEqual([]);
    expect(issues(schema, { payrateType: "Weekly" })).toHaveLength(1);
  });

  it("document upload: at least one document, each with a type and a file or a stored path", () => {
    const schema = getDocumentUploadSchema(messages);
    expect(issues(schema, { documents: [doc("sin")] })).toEqual([]);
    expect(issues(schema, { documents: [] })).toEqual([
      "documents: atLeastOneDocumentRequired",
    ]);
    expect(issues(schema, { documents: [{ documentType: "sin" }] })).toEqual([
      "documents.0.documentFile: documentFileRequired",
    ]);
  });
});
