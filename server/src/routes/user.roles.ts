import express from "express";
import {
  authenticateToken,
  isAdminOrRecruiter,
  hasAccessRole,
} from "../middleware/auth.js";
import { trustedRoleFields, roleAppMetadata } from "../utils/trustedRoles.js";
import { supabase } from "./user.supabase.js";
import { rolesActivity } from "./user.activity.js";

const router = express.Router();

/**
 * @route PATCH /api/users/:id/roles
 * @desc Set or update a user's user_metadata.user_role (string[])
 * @access Private (Admin, Recruiter)
 */
router.patch(
  "/:id/roles",
  authenticateToken,
  isAdminOrRecruiter,
  rolesActivity,
  async (req, res) => {
    try {
      const { id } = req.params as { id: string };
      const { roles } = req.body as { roles?: unknown };

      if (
        !hasAccessRole(req.user, "admin") &&
        !hasAccessRole(req.user, "recruiter_director")
      ) {
        return res.status(403).json({
          error: "Access denied",
          message: "Only admins and recruiter directors can update user roles",
        });
      }

      // Do not allow assigning 'admin' role via this endpoint
      const ALLOWED_ROLES = [
        "recruiter",
        "bookkeeper",
        "recruiter_manager",
        "accountant_manager",
        "sales",
        "recruiter_director",
      ] as const;
      const LEGACY_ROLE_ALIASES: Record<
        string,
        (typeof ALLOWED_ROLES)[number]
      > = {
        manager: "recruiter_manager",
        accountant: "bookkeeper",
      };

      // Validate roles input
      if (!Array.isArray(roles)) {
        return res
          .status(400)
          .json({
            error: "Invalid roles payload. Expected an array of strings.",
          });
      }
      const sanitizedRoles = roles
        .filter((r): r is string => typeof r === "string")
        .map((r) => r.trim())
        .map((r) => LEGACY_ROLE_ALIASES[r] ?? r)
        .filter((r) => r.length > 0);

      // Validate allowed values
      for (const r of sanitizedRoles) {
        if (!ALLOWED_ROLES.includes(r)) {
          return res.status(400).json({ error: `Invalid role: ${r}` });
        }
      }

      // Fetch current user to merge metadata safely
      const { data: userData, error: getErr } =
        await supabase.auth.admin.getUserById(id);
      if (getErr || !userData?.user) {
        console.error("Error fetching user for roles update:", getErr);
        return res.status(404).json({ error: "User not found" });
      }

      const currentMeta = (userData.user as any).user_metadata || {};
      const currentType = trustedRoleFields(userData.user as any).user_type;
      // Disallow modifying roles for admin users
      if (currentType === "admin") {
        return res
          .status(403)
          .json({ error: "Cannot modify roles for admin users" });
      }
      const updatedMeta = {
        ...currentMeta,
        user_role: sanitizedRoles,
      };

      const { data: updated, error: updErr } =
        await supabase.auth.admin.updateUserById(id, {
          user_metadata: updatedMeta,
          app_metadata: roleAppMetadata(
            currentType === "recruiter" ? "recruiter" : "jobseeker",
            sanitizedRoles
          ),
        });

      if (updErr) {
        console.error("Error updating user roles:", updErr);
        return res.status(500).json({ error: "Failed to update roles" });
      }

      // Set locals for activity logger
      res.locals.userForActivity = updated?.user || userData.user;
      res.locals.updatedRoles = sanitizedRoles;

      return res.json({ success: true, user: updated?.user });
    } catch (error) {
      console.error("Unexpected error updating roles:", error);
      res
        .status(500)
        .json({ error: "An unexpected error occurred while updating roles" });
    }
  }
);

export default router;
