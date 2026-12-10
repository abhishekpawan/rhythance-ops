import type { Request, Response } from "express";
import type { ActivityData } from "../middleware/activityLogger.js";

// What the five position write routes record in the activity log: no database, no network. Moved out of
// routes/positions.ts unchanged (R-8s); the route files pass each one to activityLogger({ onSuccess }).

export function createPositionActivity(
  req: Request,
  res: Response
): ActivityData {
  return {
    actionType: "create_position",
    actionVerb: "created",
    primaryEntityType: "position",
    primaryEntityId: res.locals.newPosition?.id,
    primaryEntityName: req.body.title,
    secondaryEntityType: "client",
    secondaryEntityId: req.body.client,
    secondaryEntityName: res.locals.clientName,
    displayMessage: `Created position "${req.body.title}" for client "${res.locals.clientName}"`,
    category: "position_management",
    priority: "normal",
    metadata: {
      positionCode: res.locals.newPosition?.position_code,
      startDate: req.body.startDate,
      employmentTerm: req.body.employmentTerm,
      employmentType: req.body.employmentType,
      numberOfPositions: req.body.numberOfPositions,
      regularPayRate: req.body.regularPayRate,
      billRate: req.body.billRate,
      location: `${req.body.city}, ${req.body.province}`,
    },
  };
}

export function updatePositionActivity(
  req: Request,
  res: Response
): ActivityData {
  return {
    actionType: "update_position",
    actionVerb: "updated",
    primaryEntityType: "position",
    primaryEntityId: req.params.id,
    primaryEntityName: req.body.title,
    secondaryEntityType: "client",
    secondaryEntityId: req.body.client,
    secondaryEntityName: res.locals.clientName,
    displayMessage: `Updated position "${req.body.title}" for client "${res.locals.clientName}"`,
    category: "position_management",
    priority: "normal",
    metadata: {
      positionCode: res.locals.updatedPosition?.position_code,
      startDate: req.body.startDate,
      employmentTerm: req.body.employmentTerm,
      employmentType: req.body.employmentType,
      numberOfPositions: req.body.numberOfPositions,
      regularPayRate: req.body.regularPayRate,
      billRate: req.body.billRate,
      location: `${req.body.city}, ${req.body.province}`,
      updatedFields: Object.keys(req.body).filter(
        (key) => key !== "clientName"
      ),
    },
  };
}

export function deletePositionActivity(
  req: Request,
  res: Response
): ActivityData {
  return {
    actionType: "delete_position",
    actionVerb: "deleted",
    primaryEntityType: "position",
    primaryEntityId: req.params.id,
    primaryEntityName:
      res.locals.deletedPosition?.title || `Position ID: ${req.params.id}`,
    secondaryEntityType: "client",
    secondaryEntityId: res.locals.deletedPosition?.client,
    secondaryEntityName: res.locals.deletedPosition?.client_name,
    displayMessage: `Deleted position "${
      res.locals.deletedPosition?.title || req.params.id
    }"`,
    category: "position_management",
    priority: "high",
    metadata: {
      positionCode: res.locals.deletedPosition?.position_code,
      clientName: res.locals.deletedPosition?.client_name,
      startDate: res.locals.deletedPosition?.start_date,
      employmentTerm: res.locals.deletedPosition?.employment_term,
      employmentType: res.locals.deletedPosition?.employment_type,
      numberOfPositions: res.locals.deletedPosition?.number_of_positions,
      location: res.locals.deletedPosition
        ? `${res.locals.deletedPosition.city}, ${res.locals.deletedPosition.province}`
        : null,
    },
  };
}

export function assignJobseekerActivity(
  req: Request,
  res: Response
): ActivityData {
  return {
    actionType: "assign_jobseeker",
    actionVerb: "assigned",
    primaryEntityType: "jobseeker",
    primaryEntityId: req.body.candidateId,
    primaryEntityName:
      res.locals.candidateName || `Candidate ID: ${req.body.candidateId}`,
    secondaryEntityType: "position",
    secondaryEntityId: req.params.id,
    secondaryEntityName: res.locals.positionTitle,
    tertiaryEntityType: "client",
    tertiaryEntityId: res.locals.clientId,
    tertiaryEntityName: res.locals.clientName,
    displayMessage: `Assigned candidate "${
      res.locals.candidateName || req.body.candidateId
    }" to position "${res.locals.positionTitle}"`,
    category: "position_management",
    priority: "normal",
    status: "active",
    metadata: {
      startDate: req.body.startDate,
      endDate: req.body.endDate,
      assignmentId: res.locals.newAssignment?.id,
      positionCode: res.locals.positionCode,
      totalAssignedCandidates: res.locals.totalAssigned,
      sendEmail: req.body.sendEmail !== false && req.body.sendEmail !== "false",
    },
  };
}

export function removeJobseekerActivity(
  req: Request,
  res: Response
): ActivityData {
  const rawSendEmail =
    req.query.sendEmail !== undefined
      ? req.query.sendEmail
      : req.body?.sendEmail;
  const shouldSendEmail =
    rawSendEmail !== false &&
    rawSendEmail !== "false" &&
    rawSendEmail !== 0 &&
    rawSendEmail !== "0";

  return {
    actionType: "remove_jobseeker",
    actionVerb: "removed",
    primaryEntityType: "jobseeker",
    primaryEntityId: req.params.candidateId,
    primaryEntityName: res.locals.candidateName,
    secondaryEntityType: "position",
    secondaryEntityId: req.params.id,
    secondaryEntityName: res.locals.positionTitle,
    tertiaryEntityType: "client",
    tertiaryEntityId: res.locals.clientId,
    tertiaryEntityName: res.locals.clientName,
    displayMessage: `Removed candidate \"${res.locals.candidateName}\" from position \"${res.locals.positionTitle}\"`,
    category: "position_management",
    priority: "normal",
    status: "removed",
    metadata: {
      removedAssignmentId: res.locals.removedAssignmentId,
      positionCode: res.locals.positionCode,
      remainingAssigned: res.locals.remainingAssigned,
      sendEmail: shouldSendEmail,
    },
  };
}
