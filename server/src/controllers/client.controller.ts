// The client endpoints, one file each (moved out of routes/clients.ts unchanged); the router imports them from here.
export { getClients } from "./client.list.js";
export { getClientDrafts } from "./client.drafts.js";
export { getClientById } from "./client.read.js";
export { createClient } from "./client.create.js";
export { updateClient } from "./client.update.js";
export { saveClientDraft } from "./client.draftSave.js";
export { getLatestClientDraft } from "./client.draftLatest.js";
export { deleteClient } from "./client.delete.js";
export { createClientDraft } from "./client.draftCreate.js";
export { getClientDraftById } from "./client.draftRead.js";
export { deleteClientDraft } from "./client.draftDelete.js";
