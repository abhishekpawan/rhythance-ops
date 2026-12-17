import type { Request, Response } from "express";
import activityLogger from "../middleware/activityLogger.js";

// The activity-log entries of the user routes (moved out of user.ts unchanged).

export const managerActivity = activityLogger({
  onSuccess: (req: Request, res: Response) => {
    const targetUser: any = res.locals.userForActivity;
    const managerUser: any = res.locals.managerForActivity || null;
    const targetName =
      targetUser?.user_metadata?.name || targetUser?.email || "Unknown";
    const managerName =
      managerUser?.user_metadata?.name || managerUser?.email || null;
    const managerId = res.locals.managerId as string | null | undefined;
    return {
      actionType: "update_user_manager",
      actionVerb: "updated",
      primaryEntityType: "user",
      primaryEntityId: targetUser?.id,
      primaryEntityName: targetName,
      secondaryEntityType: "manager",
      secondaryEntityId: managerId || null || undefined,
      secondaryEntityName: managerName || (managerId ? managerId : "None"),
      displayMessage: managerId
        ? `Updated manager for ${targetName} to ${managerName || managerId}`
        : `Removed manager for ${targetName}`,
      category: "user_management",
      priority: "normal",
      status: "completed",
      metadata: {
        newManagerId: managerId || null,
        newManagerEmail: managerUser?.email || null,
      },
    };
  },
});

export const rolesActivity = activityLogger({
  onSuccess: (req: Request, res: Response) => {
    const targetUser: any = res.locals.userForActivity;
    const targetName =
      targetUser?.user_metadata?.name || targetUser?.email || "Unknown";
    const roles: string[] = Array.isArray(res.locals.updatedRoles)
      ? res.locals.updatedRoles
      : [];
    return {
      actionType: "update_user_roles",
      actionVerb: "updated",
      primaryEntityType: "user",
      primaryEntityId: targetUser?.id,
      primaryEntityName: targetName,
      displayMessage: `Updated roles for ${targetName}`,
      category: "user_management",
      priority: "normal",
      status: "completed",
      metadata: { roles },
    };
  },
});

export const inviteActivity = activityLogger({
  onSuccess: (req: Request, res: Response) => {
    const inviterName =
      req.user?.user_metadata?.name || req.user?.email || "Unknown";
    const invitedEmail = req.body.email;
    const invitedName = req.body.name;
    const newUser = res.locals.invitedUser;

    return {
      actionType: "invite_recruiter",
      actionVerb: "invited",
      primaryEntityType: "user",
      primaryEntityId: newUser?.id || null,
      primaryEntityName: invitedEmail,
      secondaryEntityType: "recruiter",
      secondaryEntityId: req.user?.id,
      secondaryEntityName: inviterName,
      displayMessage: `${inviterName} invited ${invitedName} (${invitedEmail}) as a recruiter`,
      category: "user_management",
      priority: "normal",
      metadata: {
        invitedName,
        invitedEmail,
        inviterEmail: req.user?.email,
        userType: "recruiter",
      },
    };
  },
});

export const resendActivity = activityLogger({
  onSuccess: (req: Request, res: Response) => {
    const senderName =
      req.user?.user_metadata?.name || req.user?.email || "Unknown";
    const targetUser = res.locals.targetUser;
    const targetName =
      targetUser?.user_metadata?.name || targetUser?.email || "Unknown";
    const isEmailVerified = !!targetUser?.email_confirmed_at;

    return {
      actionType: "resend_invitation",
      actionVerb: "resent invitation to",
      primaryEntityType: "user",
      primaryEntityId: targetUser?.id,
      primaryEntityName: targetName,
      secondaryEntityType: "admin",
      secondaryEntityId: req.user?.id,
      secondaryEntityName: senderName,
      displayMessage: `${senderName} resent ${isEmailVerified ? "onboarding reminder" : "invitation"} to ${targetName}`,
      category: "user_management",
      priority: "normal",
      metadata: {
        targetEmail: targetUser?.email,
        senderEmail: req.user?.email,
        isEmailVerified,
        invitationType: isEmailVerified
          ? "onboarding_reminder"
          : "email_invitation",
      },
    };
  },
});
