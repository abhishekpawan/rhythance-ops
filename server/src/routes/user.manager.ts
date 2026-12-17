import express from "express";
import { authenticateToken, authorizeExactRoles } from "../middleware/auth.js";
import { trustedRoleFields } from "../utils/trustedRoles.js";
import { supabase } from "./user.supabase.js";
import { managerActivity } from "./user.activity.js";

const router = express.Router();

/**
 * @route PATCH /api/users/:id/manager
 * @desc Set or update a user's manager_id in user_metadata.hierarchy
 * @access Private (Admin, Recruiter Director = the All Users screen in the client; same roles as the user list)
 */
router.patch(
  "/:id/manager",
  authenticateToken,
  authorizeExactRoles(["admin", "recruiter_director"]),
  managerActivity,
  async (req, res) => {
    try {
      const { id } = req.params as { id: string };
      const { managerId } = req.body as { managerId?: string | null };

      // Basic validations
      if (managerId && managerId === id) {
        return res
          .status(400)
          .json({ error: "A user cannot be their own manager" });
      }

      // Fetch current user to merge metadata safely
      const { data: userData, error: getErr } =
        await supabase.auth.admin.getUserById(id);
      if (getErr || !userData?.user) {
        console.error("Error fetching user for manager update:", getErr);
        return res.status(404).json({ error: "User not found" });
      }

      // If assigning a manager, validate that it doesn't create a cycle and the manager is eligible
      if (managerId) {
        // Fetch manager user data
        const { data: managerData, error: managerErr } =
          await supabase.auth.admin.getUserById(managerId);
        if (managerErr || !managerData?.user) {
          console.error("Error fetching manager user:", managerErr);
          return res.status(400).json({ error: "Invalid manager selected" });
        }

        const managerType = trustedRoleFields(
          managerData.user as any
        ).user_type;
        if (managerType === "jobseeker") {
          return res
            .status(400)
            .json({ error: "Jobseekers cannot be assigned as managers" });
        }

        // Detect cycle: walk up the manager chain starting from managerId
        const visited = new Set<string>();
        let currentId: string | null = managerId;
        let hops = 0;
        const MAX_HOPS = 100; // safety guard
        while (currentId && hops < MAX_HOPS) {
          if (currentId === id) {
            return res
              .status(400)
              .json({
                error:
                  "Selecting this manager would create a circular hierarchy",
              });
          }
          if (visited.has(currentId)) break;
          visited.add(currentId);

          const { data: currData, error: currErr } =
            await supabase.auth.admin.getUserById(currentId);
          if (currErr || !currData?.user) break;
          const meta = (currData.user as any).user_metadata || {};
          const nextMgr = meta?.hierarchy?.manager_id as string | undefined;
          currentId = nextMgr ?? null;
          hops += 1;
        }
        // Expose manager user for activity logging
        res.locals.managerForActivity = managerData.user;
      }

      const currentMeta = (userData.user as any).user_metadata || {};
      const currentHierarchy = (currentMeta.hierarchy || {}) as Record<
        string,
        unknown
      >;

      const updatedMeta = {
        ...currentMeta,
        hierarchy: {
          ...currentHierarchy,
          manager_id: managerId || null,
        },
      };

      const { data: updated, error: updErr } =
        await supabase.auth.admin.updateUserById(id, {
          user_metadata: updatedMeta,
        });

      if (updErr) {
        console.error("Error updating manager_id:", updErr);
        return res.status(500).json({ error: "Failed to update manager" });
      }

      // Set locals for activity logger
      res.locals.userForActivity = updated?.user || userData.user;
      res.locals.managerId = managerId || null;

      return res.json({
        success: true,
        user: updated?.user,
      });
    } catch (error) {
      console.error("Unexpected error updating manager:", error);
      res
        .status(500)
        .json({ error: "An unexpected error occurred while updating manager" });
    }
  }
);

export default router;
