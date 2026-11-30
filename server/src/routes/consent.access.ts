import { Request, Response, NextFunction } from "express";
import { hasUserMetadataRole } from "../services/consent.helpers.js";

export function requireSuperAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }

  if (!hasUserMetadataRole(req.user, "superadmin")) {
    return res.status(403).json({
      error: "Access denied",
      message: "Only super admins can create consent requests",
    });
  }

  return next();
}
