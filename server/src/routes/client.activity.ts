import { activityLogger } from "../middleware/activityLogger.js";

// The activity-log entries of the client routes (moved out of clients.ts unchanged).

export const createClientActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "create_client",
    actionVerb: "created",
    primaryEntityType: "client",
    primaryEntityId: res.locals.newClient?.id,
    primaryEntityName: req.body.companyName,
    displayMessage: `Created client "${req.body.companyName}"`,
    category: "client_management",
    priority: "normal",
    metadata: {
      shortCode: req.body.shortCode,
      clientManager: req.body.clientManager,
      website: req.body.website,
    },
  }),
});

export const updateClientActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "update_client",
    actionVerb: "updated",
    primaryEntityType: "client",
    primaryEntityId: req.params.id,
    primaryEntityName: req.body.companyName,
    displayMessage: `Updated client "${req.body.companyName}"`,
    category: "client_management",
    priority: "normal",
    metadata: {
      shortCode: req.body.shortCode,
      clientManager: req.body.clientManager,
      website: req.body.website,
      updatedFields: Object.keys(req.body).filter(
        (key) => req.body[key] !== undefined
      ),
    },
  }),
});

export const saveDraftActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "update_client_draft",
    actionVerb: "updated draft",
    primaryEntityType: "client_draft",
    primaryEntityId: req.params.id || res.locals.updatedDraft?.id,
    primaryEntityName:
      req.body.companyName ||
      res.locals.updatedDraft?.company_name ||
      "Unnamed Client Draft",
    displayMessage: `Updated client draft for "${req.body.companyName || res.locals.updatedDraft?.company_name || "Unnamed Client"}"`,
    category: "client_management",
    priority: "low",
    metadata: {
      shortCode: req.body.shortCode,
      clientManager: req.body.clientManager,
      isDraft: true,
      isNewDraft: !req.params.id,
    },
  }),
});

export const deleteClientActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "delete_client",
    actionVerb: "deleted",
    primaryEntityType: "client",
    primaryEntityId: req.params.id,
    primaryEntityName:
      res.locals.deletedClient?.company_name || `Client ID: ${req.params.id}`,
    displayMessage: `Deleted client "${res.locals.deletedClient?.company_name || req.params.id}"`,
    category: "client_management",
    priority: "high",
    metadata: {
      deletedClientData: res.locals.deletedClient
        ? {
            shortCode: res.locals.deletedClient.short_code,
            billingName: res.locals.deletedClient.billing_name,
            clientManager: res.locals.deletedClient.client_manager,
          }
        : null,
    },
  }),
});

export const createDraftActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "create_client_draft",
    actionVerb: "created draft",
    primaryEntityType: "client_draft",
    primaryEntityId: res.locals.newDraft?.id,
    primaryEntityName: req.body.companyName || "Unnamed Client Draft",
    displayMessage: `Created client draft for "${req.body.companyName || "Unnamed Client"}"`,
    category: "client_management",
    priority: "low",
    metadata: {
      shortCode: req.body.shortCode,
      clientManager: req.body.clientManager,
      isDraft: true,
    },
  }),
});

export const deleteDraftActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "delete_client_draft",
    actionVerb: "deleted draft",
    primaryEntityType: "client_draft",
    primaryEntityId: req.params.id,
    primaryEntityName: res.locals.deletedDraft?.company_name || "Client Draft",
    displayMessage: `Deleted client draft for "${res.locals.deletedDraft?.company_name || "Unknown Client"}"`,
    category: "client_management",
    priority: "low",
    metadata: {
      draftId: req.params.id,
      isDraft: true,
    },
  }),
});
