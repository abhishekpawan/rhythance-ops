import type { Request, Response } from "express";
import type { ActivityData } from "../middleware/activityLogger.js";

// What the three position draft write routes record in the activity log: no database, no network. Moved out of
// routes/positionDrafts.ts unchanged (R-8s).

export function createPositionDraftActivity(
  req: Request,
  res: Response
): ActivityData {
  return {
    actionType: "create_position_draft",
    actionVerb: "created",
    primaryEntityType: "position_draft",
    primaryEntityId: res.locals.savedDraft?.id,
    primaryEntityName:
      res.locals.draftData?.title ||
      req.body.title ||
      "Untitled Position Draft",
    secondaryEntityType:
      res.locals.draftData?.client || req.body.client ? "client" : undefined,
    secondaryEntityId: res.locals.draftData?.client || req.body.client,
    secondaryEntityName: res.locals.clientName,
    displayMessage: `Created position draft "${
      res.locals.draftData?.title || req.body.title || "Untitled Position Draft"
    }"${res.locals.clientName ? ` for client "${res.locals.clientName}"` : ""}`,
    category: "position_management",
    priority: "normal",
    metadata: {
      positionCode: res.locals.draftData?.positionCode || req.body.positionCode,
      startDate: res.locals.draftData?.startDate || req.body.startDate,
      employmentTerm:
        res.locals.draftData?.employmentTerm || req.body.employmentTerm,
      employmentType:
        res.locals.draftData?.employmentType || req.body.employmentType,
      numberOfPositions:
        res.locals.draftData?.numberOfPositions || req.body.numberOfPositions,
      location:
        (res.locals.draftData?.city && res.locals.draftData?.province) ||
        (req.body.city && req.body.province)
          ? `${res.locals.draftData?.city || req.body.city}, ${
              res.locals.draftData?.province || req.body.province
            }`
          : null,
      isDraft: true,
    },
  };
}

export function updatePositionDraftActivity(
  req: Request,
  res: Response
): ActivityData {
  return {
    actionType: "update_position_draft",
    actionVerb: "updated",
    primaryEntityType: "position_draft",
    primaryEntityId: req.params.id,
    primaryEntityName:
      res.locals.draftData?.title ||
      req.body.title ||
      "Untitled Position Draft",
    secondaryEntityType:
      res.locals.draftData?.client || req.body.client ? "client" : undefined,
    secondaryEntityId: res.locals.draftData?.client || req.body.client,
    secondaryEntityName: res.locals.clientName,
    displayMessage: `Updated position draft "${
      res.locals.draftData?.title || req.body.title || "Untitled Position Draft"
    }"${res.locals.clientName ? ` for client "${res.locals.clientName}"` : ""}`,
    category: "position_management",
    priority: "normal",
    metadata: {
      positionCode: res.locals.draftData?.positionCode || req.body.positionCode,
      startDate: res.locals.draftData?.startDate || req.body.startDate,
      employmentTerm:
        res.locals.draftData?.employmentTerm || req.body.employmentTerm,
      employmentType:
        res.locals.draftData?.employmentType || req.body.employmentType,
      numberOfPositions:
        res.locals.draftData?.numberOfPositions || req.body.numberOfPositions,
      location:
        (res.locals.draftData?.city && res.locals.draftData?.province) ||
        (req.body.city && req.body.province)
          ? `${res.locals.draftData?.city || req.body.city}, ${
              res.locals.draftData?.province || req.body.province
            }`
          : null,
      isDraft: true,
    },
  };
}

export function deletePositionDraftActivity(
  req: Request,
  res: Response
): ActivityData {
  return {
    actionType: "delete_position_draft",
    actionVerb: "deleted",
    primaryEntityType: "position_draft",
    primaryEntityId: req.params.id,
    primaryEntityName:
      res.locals.deletedDraft?.title || `Position Draft ID: ${req.params.id}`,
    secondaryEntityType: res.locals.deletedDraft?.client_name
      ? "client"
      : undefined,
    secondaryEntityId: res.locals.deletedDraft?.client,
    secondaryEntityName: res.locals.deletedDraft?.client_name,
    displayMessage: `Deleted position draft "${
      res.locals.deletedDraft?.title || req.params.id
    }"${
      res.locals.deletedDraft?.client_name
        ? ` for client "${res.locals.deletedDraft.client_name}"`
        : ""
    }`,
    category: "position_management",
    priority: "normal",
    metadata: {
      positionCode: res.locals.deletedDraft?.position_code,
      startDate: res.locals.deletedDraft?.start_date,
      employmentTerm: res.locals.deletedDraft?.employment_term,
      employmentType: res.locals.deletedDraft?.employment_type,
      numberOfPositions: res.locals.deletedDraft?.number_of_positions,
      location:
        res.locals.deletedDraft?.city && res.locals.deletedDraft?.province
          ? `${res.locals.deletedDraft.city}, ${res.locals.deletedDraft.province}`
          : null,
      isDraft: true,
    },
  };
}
