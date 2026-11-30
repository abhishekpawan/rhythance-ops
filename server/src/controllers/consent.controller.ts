// The consent endpoints, one file each (moved out of routes/consent.ts unchanged); the router imports them from here.
export { listTemplates } from "./consent.templateList.js";
export { createTemplate } from "./consent.templateCreate.js";
export { deleteTemplate } from "./consent.templateDelete.js";
export { listDocuments } from "./consent.documentList.js";
export { listRecords } from "./consent.recordList.js";
export { createRequest } from "./consent.request.js";
export { resendRequest } from "./consent.resend.js";
export { viewConsent } from "./consent.view.js";
export { submitConsent } from "./consent.submit.js";
export { listEntityRecords } from "./consent.entityRecords.js";
export { getOnboardingConsent } from "./consent.onboarding.js";
