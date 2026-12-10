import { z } from "zod";

// A saved position or draft can hold null where the form wants text (the table keeps a field nobody typed as null): the form
// reads null as "nothing typed", so such a position can be saved again without typing the empty fields (inbox 136). A field
// that was null and is not touched goes back as null, so what the table holds does not change. (`z.preprocess` is not used:
// once a field has failed, zod hands the next preprocessed field its raw value and the checks below would meet a null.)
const optionalText = z.string().nullish();
const flag = z
  .boolean()
  .nullish()
  .transform((value) => value ?? false);
const textOrDefault = (fallback: string) =>
  z
    .string()
    .nullish()
    .transform((value) => value ?? fallback);
// null is "required" like an empty box, in the page's words
const requiredText = (message: string) =>
  z
    .string({ invalid_type_error: message, required_error: message })
    .min(1, { message });

// Define form schema function to support translations
export const createPositionFormSchema = (t: (key: string) => string) => {
  const detailRowSchema = z.object({
    subcategoryPosition: z.string(),
    payrateType: z
      .string()
      .min(1, { message: t("positionCreate.errors.payrateTypeRequired") }),
    numberOfPositions: z.coerce.number().min(1, {
      message: t("positionCreate.errors.numberOfPositionsRequired"),
    }),
    regularPayRate: z
      .string()
      .min(1, { message: t("positionCreate.errors.regularPayRateRequired") }),
    premiumPayRate: z.string().optional(),
    markup: z.string().optional(),
    billRate: z
      .string()
      .min(1, { message: t("positionCreate.errors.billRateRequired") }),
  });

  const documentsSchema = z.object({
    license: z.boolean().default(false),
    driverAbstract: z.boolean().default(false),
    tdgCertificate: z.boolean().default(false),
    sin: z.boolean().default(false),
    immigrationStatus: z.boolean().default(false),
    passport: z.boolean().default(false),
    cvor: z.boolean().default(false),
    resume: z.boolean().default(false),
    articlesOfIncorporation: z.boolean().default(false),
    directDeposit: z.boolean().default(false),
  });

  return z
    .object({
      client: requiredText(t("positionCreate.errors.clientRequired")),
      title: requiredText(t("positionCreate.errors.titleRequired")),
      positionCode: optionalText,
      startDate: requiredText(t("positionCreate.errors.startDateRequired")),
      endDate: requiredText(t("positionCreate.errors.endDateRequired")),
      showOnJobPortal: flag,
      stat: flag,
      isSubcategoryForm: flag,
      subcategoryPosition: z
        .array(z.string())
        .nullish()
        .transform((value) => value ?? []),
      subcategoryPositionDetails: z
        .array(detailRowSchema)
        .nullish()
        .transform((value) => value ?? []),
      clientManager: optionalText,
      salesManager: optionalText,
      positionNumber: optionalText,
      description: requiredText(t("positionCreate.errors.descriptionRequired")),

      streetAddress: requiredText(
        t("positionCreate.errors.streetAddressRequired")
      ),
      city: requiredText(t("positionCreate.errors.cityRequired")),
      province: requiredText(t("positionCreate.errors.provinceRequired")),
      postalCode: requiredText(t("positionCreate.errors.postalCodeRequired")),

      employmentTerm: requiredText(
        t("positionCreate.errors.employmentTermRequired")
      ),
      employmentType: requiredText(
        t("positionCreate.errors.employmentTypeRequired")
      ),
      positionCategory: requiredText(
        t("positionCreate.errors.positionCategoryRequired")
      ),
      experience: requiredText(t("positionCreate.errors.experienceRequired")),

      documentsRequired: documentsSchema
        .nullish()
        .transform((value) => value ?? documentsSchema.parse({})),

      // Optional at schema level; enforced in superRefine for non-subcategory.
      payrateType: optionalText,
      numberOfPositions: z.coerce.number().optional(),
      regularPayRate: optionalText,
      premiumPayRate: optionalText,
      markup: optionalText,
      billRate: optionalText,

      overtimeEnabled: flag,
      overtimeHours: optionalText,
      overtimeBillRate: optionalText,
      overtimePayRate: optionalText,

      preferredPaymentMethod: textOrDefault("N/A"),
      terms: textOrDefault("N/A"),

      notes: requiredText(t("positionCreate.errors.notesRequired")),
      assignedTo: optionalText,
      projCompDate: optionalText,
      taskTime: optionalText,
    })
    .superRefine((data, ctx) => {
      if (data.isSubcategoryForm) {
        const labels = data.subcategoryPosition
          .map((x) => String(x).trim())
          .filter(Boolean);
        if (labels.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t("positionCreate.errors.subcategoryPositionRequired"),
            path: ["subcategoryPosition"],
          });
          return;
        }

        const details = data.subcategoryPositionDetails ?? [];
        if (details.length !== labels.length) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: t(
              "positionCreate.errors.subcategoryPositionDetailsMismatch"
            ),
            path: ["subcategoryPositionDetails"],
          });
          return;
        }

        for (let i = 0; i < labels.length; i++) {
          const lab = labels[i];
          const row = details[i];
          if (!row || String(row.subcategoryPosition).trim() !== lab) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t(
                "positionCreate.errors.subcategoryPositionDetailsMismatch"
              ),
              path: ["subcategoryPositionDetails", i],
            });
          }
        }
        return;
      }

      if (
        !Object.values(data.documentsRequired).some((value) => value === true)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("positionCreate.errors.documentsRequired"),
          path: ["documentsRequired", "root"],
        });
      }
      if (!data.payrateType?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("positionCreate.errors.payrateTypeRequired"),
          path: ["payrateType"],
        });
      }
      if (
        data.numberOfPositions === undefined ||
        data.numberOfPositions === null ||
        Number(data.numberOfPositions) < 1 ||
        Number.isNaN(Number(data.numberOfPositions))
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("positionCreate.errors.numberOfPositionsRequired"),
          path: ["numberOfPositions"],
        });
      }
      if (!data.regularPayRate?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("positionCreate.errors.regularPayRateRequired"),
          path: ["regularPayRate"],
        });
      }
      if (!data.billRate?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t("positionCreate.errors.billRateRequired"),
          path: ["billRate"],
        });
      }
    })
    .refine(
      (data) => {
        if (data.overtimeEnabled) {
          return (
            !!data.overtimeHours &&
            data.overtimeHours.trim() !== "" &&
            !!data.overtimeBillRate &&
            data.overtimeBillRate.trim() !== "" &&
            !!data.overtimePayRate &&
            data.overtimePayRate.trim() !== ""
          );
        }
        return true;
      },
      {
        message: t("positionCreate.errors.overtimeFieldsRequired"),
        path: ["overtimeEnabled"],
      }
    )
    .transform((data) => {
      if (!data.overtimeEnabled) {
        return {
          ...data,
          overtimeHours: "",
          overtimeBillRate: "",
          overtimePayRate: "",
        };
      }
      return data;
    });
};

export type PositionFormData = z.infer<
  ReturnType<typeof createPositionFormSchema>
>;
