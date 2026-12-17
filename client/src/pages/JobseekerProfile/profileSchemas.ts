import { z } from "zod";

// The step schemas, the document schemas and the whole form's schema live in schemas/ (moved out of this file
// unchanged, R-9s); everything is exported from here as before.
import { getPersonalInfoSchema } from "./schemas/personalInfoSchema";
import {
  getAddressQualificationsSchema,
  getCompensationSchema,
} from "./schemas/addressCompensationSchemas";
import { getDocumentUploadSchema } from "./schemas/documentSchemas";
import { createFormSchema } from "./schemas/createFormSchema";

export {
  getPersonalInfoSchema,
  getAddressQualificationsSchema,
  getCompensationSchema,
  getDocumentUploadSchema,
  createFormSchema,
};

// Type inference for form data
export type JobseekerProfileFormData = z.infer<
  ReturnType<typeof createFormSchema>
>;
export type PersonalInfoFormData = z.infer<
  ReturnType<typeof getPersonalInfoSchema>
>;
export type AddressQualificationsFormData = z.infer<
  ReturnType<typeof getAddressQualificationsSchema>
>;
export type CompensationFormData = z.infer<
  ReturnType<typeof getCompensationSchema>
>;
