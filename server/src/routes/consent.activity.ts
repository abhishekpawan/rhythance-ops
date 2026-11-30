import { activityLogger } from "../middleware/activityLogger.js";

export const requestActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "create_consent_request",
    actionVerb: "created",
    primaryEntityType: "consent_document",
    primaryEntityId: res.locals.consentDocument?.id,
    primaryEntityName:
      res.locals.consentDocument?.file_name ||
      req.body.fileName ||
      "Consent Document",
    displayMessage: `Created consent request "${res.locals.consentDocument?.file_name || req.body.fileName || "Consent Document"}" for ${res.locals.recipientCount || 0} recipients`,
    category: "consent_management",
    priority: "normal",
    metadata: {
      fileName: res.locals.consentDocument?.file_name || req.body.fileName,
      recipientCount: res.locals.recipientCount,
      recipientType: req.body.recipientType,
      consentMode: req.body.consentMode || "standard",
      templateId: req.body.templateId || null,
    },
  }),
});

export const resendActivity = activityLogger({
  onSuccess: (req, res) => ({
    actionType: "resend_consent_request",
    actionVerb: "resent",
    primaryEntityType: "consent_record",
    primaryEntityId: undefined,
    primaryEntityName: `${req.body.recordIds?.length || 0} consent emails`,
    displayMessage: `Resent ${req.body.recordIds?.length || 0} consent emails`,
    category: "consent_management",
    priority: "normal",
    metadata: {
      recordIds: req.body.recordIds,
      recordCount: req.body.recordIds?.length || 0,
    },
  }),
});
