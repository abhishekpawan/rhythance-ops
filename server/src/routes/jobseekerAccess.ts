import type { NextFunction, Request, Response } from "express";
import {
  authorizeExactRoles,
  hasAccessRole,
  hasExactAccessRole,
} from "../middleware/auth.js";
import {
  JOBSEEKER_VIEW_ROLES,
  JOBSEEKER_WRITE_ROLES,
} from "../config/jobseekerRoles.js";

/** Staff roles of JOBSEEKER_VIEW_ROLES only (exact, as the screens): the list, the status buttons. */
export const authorizeJobseekerViewers =
  authorizeExactRoles(JOBSEEKER_VIEW_ROLES);

/** Staff roles of JOBSEEKER_WRITE_ROLES only (exact, as the screens): drafts and creating profiles. */
export const authorizeJobseekerWriters = authorizeExactRoles(
  JOBSEEKER_WRITE_ROLES
);

export const isJobseekerWriter = (user: Express.Request["user"]): boolean =>
  JOBSEEKER_WRITE_ROLES.some((role) => hasExactAccessRole(user, role));

const isStaffAccount = (user: Express.Request["user"]): boolean =>
  hasAccessRole(user, "admin") || hasAccessRole(user, "recruiter");

/**
 * For a route a jobseeker may call on their own record: a staff account must hold one of `roles` (403 before anything is
 * read), anyone else goes on, and the handler lets them in only for their own profile.
 */
export const authorizeStaffOrOwner =
  (roles: string[]) => (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    if (
      isStaffAccount(req.user) &&
      !roles.some((role) => hasExactAccessRole(req.user, role))
    ) {
      return res.status(403).json({
        error: "Access denied",
        message: `This resource is only accessible to: ${roles.join(", ")}`,
      });
    }
    next();
  };
