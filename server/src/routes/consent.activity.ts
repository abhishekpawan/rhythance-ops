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

export const submitActivity = activityLogger({
  onSuccess: (req, res) => {
    const entityData = res.locals.entityData;
    const recordData = res.locals.recordData;

    return {
      actionType: "user_consent_given",
      actionVerb: "provided consent",
      primaryEntityType:
        recordData?.consentable_type === "client"
          ? "client"
          : "jobseeker_profile",
      primaryEntityId: recordData?.consentable_id,
      primaryEntityName: entityData?.name || "Unknown",
      secondaryEntityType: "consent_document",
      secondaryEntityId: recordData?.document_id,
      secondaryEntityName:
        recordData?.document?.file_name || "Unknown Document",
      displayMessage: `${entityData?.name || "Unknown"} provided digital consent for "${recordData?.document?.file_name || "Unknown Document"}"`,
      category: "consent_management",
      priority: "normal",
      metadata: {
        consentedName: req.body.consentedName,
        entityType: recordData?.consentable_type,
        documentVersion: recordData?.document?.version,
        ipAddress: (() => {
          const forwarded = req.headers["x-forwarded-for"];
          const realIP = req.headers["x-real-ip"];
          const cfConnectingIP = req.headers["cf-connecting-ip"];

          if (forwarded) {
            const forwardedArray = Array.isArray(forwarded)
              ? forwarded
              : forwarded.split(",");
            return forwardedArray[0].trim();
          }
          if (realIP) return Array.isArray(realIP) ? realIP[0] : realIP;
          if (cfConnectingIP)
            return Array.isArray(cfConnectingIP)
              ? cfConnectingIP[0]
              : cfConnectingIP;
          return req.ip || req.socket.remoteAddress || "unknown";
        })(),
      },
    };
  },
});
