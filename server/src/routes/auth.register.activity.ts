import type { Request, Response } from "express";
import { activityLogger } from "../middleware/activityLogger.js";

// The activity-log entry of the sign-up route (moved out of auth.ts unchanged).
export const registerActivity = activityLogger({
  onSuccess: (req: Request, res: Response) => {
    // For registration, we need to create a mock system user context
    if (!req.user) {
      req.user = {
        id: "00000000-0000-0000-0000-000000000000", // System UUID
        email: "system@system.local",
        user_metadata: {
          name: "System",
          user_type: "admin",
        },
      } as any;
    }

    return {
      actionType: "user_registration",
      actionVerb: "registered",
      primaryEntityType: "user",
      primaryEntityId: res.locals.newUser?.id,
      primaryEntityName: res.locals.newUser?.email || req.body.email,
      secondaryEntityType: "user_profile",
      secondaryEntityId: res.locals.newUser?.id,
      secondaryEntityName:
        res.locals.newUser?.user_metadata?.name || req.body.name || "Unknown",
      displayMessage: `New user registered: ${res.locals.newUser?.email || req.body.email}`,
      category: "user_management",
      priority: "normal",
      metadata: {
        userType: res.locals.newUser?.user_metadata?.user_type || "jobseeker",
        email: res.locals.newUser?.email,
        name: res.locals.newUser?.user_metadata?.name,
        hasPhoneNumber: !!req.body.phoneNumber,
        registrationMethod: "email_password",
      },
    };
  },
});
