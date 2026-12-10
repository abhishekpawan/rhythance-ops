import { Router } from "express";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { sanitizeInputs } from "../middleware/security.js";
import { authorizePositionWriters } from "./positionWriteRoles.js";
import { activityLogger } from "../middleware/activityLogger.js";
import {
  createPositionDraftActivity,
  deletePositionDraftActivity,
  updatePositionDraftActivity,
} from "../services/positionDraft.activity.js";
import {
  listPositionDrafts,
  createPositionDraft,
  updatePositionDraft,
  getPositionDraft,
  deletePositionDraft,
} from "../controllers/positionDraft.controller.js";

const router = Router();

/**
 * Get all position drafts for the user with pagination and filtering
 * GET /api/positions/draft
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  listPositionDrafts
);

/**
 * Save position draft
 * POST /api/positions/draft
 * @access Private (Admin, Recruiter Manager, Recruiter Director)
 */
router.post(
  "/",
  authenticateToken,
  authorizePositionWriters,
  sanitizeInputs,
  activityLogger({ onSuccess: createPositionDraftActivity }),
  createPositionDraft
);

/**
 * Update position draft
 * PUT /api/positions/draft
 * @access Private (Admin, Recruiter Manager, Recruiter Director)
 */
router.put(
  "/:id",
  authenticateToken,
  authorizePositionWriters,
  sanitizeInputs,
  activityLogger({ onSuccess: updatePositionDraftActivity }),
  updatePositionDraft
);

/**
 * Get position draft by ID
 * GET /api/positions/draft/:id
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  getPositionDraft
);

/**
 * Delete a position draft
 * DELETE /api/positions/draft/:id
 * @access Private (Admin, Recruiter)
 */
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  activityLogger({ onSuccess: deletePositionDraftActivity }),
  deletePositionDraft
);

export default router;
