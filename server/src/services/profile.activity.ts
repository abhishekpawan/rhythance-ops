import type { Request, Response } from "express";
import type { ActivityData } from "../middleware/activityLogger.js";

// What POST /api/profile/submit records in the activity log (moved out of routes/profile.ts unchanged, R-9s); the route
// passes it to activityLogger({ onSuccess }).

export const submitProfileActivity = (
  req: Request,
  res: Response
): ActivityData => ({
  actionType: "create_jobseeker",
  actionVerb: "created",
  primaryEntityType: "jobseeker",
  primaryEntityId: res.locals.newProfile?.id,
  primaryEntityName: `${req.body.firstName} ${req.body.lastName}`,
  displayMessage: `Created jobseeker profile for "${req.body.firstName} ${req.body.lastName}"`,
  category: "candidate_management",
  priority: "normal",
  metadata: {
    email: req.body.email,
    mobile: req.body.mobile,
    licenseNumber: req.body.licenseNumber,
    passportNumber: req.body.passportNumber,
    workPreference: req.body.workPreference,
    accountCreated: res.locals.accountCreated || false,
  },
});
