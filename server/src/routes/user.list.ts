import express from "express";
import {
  authenticateToken,
  authorizeExactRoles,
  getResolvedUserRoles,
} from "../middleware/auth.js";
import { supabase } from "./user.supabase.js";
import {
  applyUserFilters,
  formatAuthUser,
  type ListAuthUser,
} from "./user.format.js";

const router = express.Router();

/**
 * @route GET /api/users
 * @desc Get all auth users with filters and pagination
 * @access Private (Admin, Recruiter Director = ALL_USERS_ROLES and RECRUITER_HIERARCHY_ROLES in the client)
 */
router.get(
  "/",
  authenticateToken,
  authorizeExactRoles(["admin", "recruiter_director"]),
  async (req, res) => {
    try {
      // Extract pagination and filter parameters from query
      const {
        page = "1",
        limit = "10",
        search = "",
        nameFilter = "",
        emailFilter = "",
        mobileFilter = "",
        userTypeFilter = "",
        emailVerifiedFilter = "",
        userRoleFilter = "",
        managerIdFilter = "",
      } = req.query as {
        page?: string;
        limit?: string;
        search?: string;
        nameFilter?: string;
        emailFilter?: string;
        mobileFilter?: string;
        userTypeFilter?: string;
        emailVerifiedFilter?: string;
        userRoleFilter?: string;
        managerIdFilter?: string;
      };

      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const offset = (pageNum - 1) * limitNum;

      // Fetch all users (no filters, no pagination)
      const { data: allUsers, error } = await supabase.rpc("list_auth_users", {
        search: null,
        name_filter: null,
        email_filter: null,
        mobile_filter: null,
        user_type_filter: null,
        email_verified_filter: null,
        limit_count: 10000, // fetch a large number
        offset_count: 0,
      });

      if (error) {
        console.error("Error calling list_auth_users function:", error);
        return res.status(500).json({ error: "Failed to fetch users" });
      }

      let formattedUsers = (allUsers || []).map(formatAuthUser);

      formattedUsers = applyUserFilters(formattedUsers, {
        search,
        nameFilter,
        emailFilter,
        mobileFilter,
        userTypeFilter,
        emailVerifiedFilter,
        userRoleFilter,
        managerIdFilter,
      });

      const total = allUsers ? allUsers.length : 0;
      const totalFiltered = formattedUsers.length;
      const totalPages = Math.ceil(totalFiltered / limitNum);
      const paginatedUsers = formattedUsers.slice(offset, offset + limitNum);

      res.json({
        users: paginatedUsers,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalFiltered,
          totalPages,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1,
        },
      });
    } catch (error) {
      console.error("Unexpected error fetching auth users:", error);
      res
        .status(500)
        .json({
          error: "An unexpected error occurred while fetching auth users",
        });
    }
  }
);

/**
 * @route GET /api/users/:id
 * @desc Get a single auth user by ID
 * @access Private (Admin, Recruiter Director)
 */
router.get(
  "/:id",
  authenticateToken,
  authorizeExactRoles(["admin", "recruiter_director"]),
  async (req, res) => {
    try {
      const { id } = req.params as { id: string };

      const { data: allUsers, error } = await supabase.rpc("list_auth_users", {
        search: null,
        name_filter: null,
        email_filter: null,
        mobile_filter: null,
        user_type_filter: null,
        email_verified_filter: null,
        limit_count: 10000,
        offset_count: 0,
      });

      if (error) {
        console.error("Error calling list_auth_users function:", error);
        return res.status(500).json({ error: "Failed to fetch user" });
      }

      const match = (allUsers as ListAuthUser[]).find((u) => u.id === id);
      if (!match) {
        return res.status(404).json({ error: "User not found" });
      }

      const meta = match.user_metadata || {};
      const rolesSource = meta?.user_role;
      const roles = Array.isArray(rolesSource)
        ? rolesSource.filter((r: unknown): r is string => typeof r === "string")
        : [];
      const resolvedRoles = getResolvedUserRoles({
        id: match.id,
        user_metadata: meta,
      } as any);

      const formatted = {
        id: match.id,
        email: match.email,
        name: meta.name || "",
        userType: meta.user_type || "",
        phoneNumber: meta.phoneNumber || "",
        emailVerified: !!match.email_confirmed_at,
        createdAt: match.created_at,
        lastSignInAt: match.last_sign_in_at,
        roles,
        resolvedRoles,
        raw: match,
      };

      res.json(formatted);
    } catch (error) {
      console.error("Unexpected error fetching auth user by id:", error);
      res
        .status(500)
        .json({
          error: "An unexpected error occurred while fetching auth user",
        });
    }
  }
);

export default router;
