// The consent endpoints, one file each (moved out of routes/consent.ts unchanged); the router imports them from here.
export { listTemplates } from "./consent.templateList.js";
export { createTemplate } from "./consent.templateCreate.js";
export { deleteTemplate } from "./consent.templateDelete.js";
export { listDocuments } from "./consent.documentList.js";
export { listRecords } from "./consent.recordList.js";
