import { Router } from "express";
import {
  authenticateToken,
  authorizeExactRoles,
  authorizeRoles,
} from "../middleware/auth.js";
import { sanitizeInputs } from "../middleware/security.js";
import { authorizePositionWriters } from "./positionWriteRoles.js";
import { activityLogger } from "../middleware/activityLogger.js";
import {
  assignJobseekerActivity,
  createPositionActivity,
  deletePositionActivity,
  removeJobseekerActivity,
  updatePositionActivity,
} from "../services/position.activity.js";
import { assignMail, removeMail } from "./position.mail.js";
import {
  listPositions,
  listClientPositions,
  getPosition,
  generatePositionCode,
  createPosition,
  updatePosition,
  deletePosition,
  assignCandidate,
  removeCandidate,
  getPositionAssignments,
  getCandidateAssignments,
} from "../controllers/position.controller.js";

const router = Router();

/**
 * Get all positions with pagination and filtering
 * GET /api/positions
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  listPositions
);

/**
 * Get all positions for a specific client with pagination and filtering
 * GET /api/positions/client/:clientId
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/client/:clientId",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  listClientPositions
);

/**
 * Get position by ID
 * GET /api/positions/:id
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  getPosition
);

/**
 * Generate next position code for a client
 * GET /api/positions/generate-code/:clientId
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/generate-code/:clientId",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  generatePositionCode
);

/**
 * Create a new position
 * POST /api/positions
 * @access Private (Admin, Recruiter Manager, Recruiter Director)
 */
router.post(
  "/",
  authenticateToken,
  authorizePositionWriters,
  sanitizeInputs,
  activityLogger({ onSuccess: createPositionActivity }),
  createPosition
);

/**
 * Update an existing position
 * PUT /api/positions/:id
 * @access Private (Admin, Recruiter Manager, Recruiter Director)
 */
router.put(
  "/:id",
  authenticateToken,
  authorizePositionWriters,
  sanitizeInputs,
  activityLogger({ onSuccess: updatePositionActivity }),
  updatePosition
);

/**
 * Delete a position
 * DELETE /api/positions/:id
 * @access Private (Admin, Recruiter)
 */
router.delete(
  "/:id",
  authenticateToken,
  authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"]),
  activityLogger({ onSuccess: deletePositionActivity }),
  deletePosition
);

/**
 * Assign candidate to position
 * POST /api/positions/:id/assign
 * @access Private (Admin, Recruiter)
 */
router.post(
  "/:id/assign",
  authenticateToken,
  authorizeExactRoles([
    "admin",
    "recruiter",
    "recruiter_manager",
    "recruiter_director",
  ]),
  sanitizeInputs,
  activityLogger({ onSuccess: assignJobseekerActivity }),
  assignMail,
  assignCandidate
);

/**
 * Remove candidate from position
 * DELETE /api/positions/:id/assign/:candidateId
 * @access Private (Admin, Recruiter)
 */
router.delete(
  "/:id/assign/:candidateId",
  authenticateToken,
  authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"]),
  activityLogger({ onSuccess: removeJobseekerActivity }),
  removeMail,
  removeCandidate
);

/**
 * Get position assignments
 * GET /api/positions/:id/assignments
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/:id/assignments",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  getPositionAssignments
);

/**
 * Get all position assignments for a specific candidate with advanced filtering
 * GET /api/positions/candidate/:candidateId/assignments
 * @access Private (Admin, Recruiter; a JobSeeker only their own id, without the agency's money fields)
 */
router.get(
  "/candidate/:candidateId/assignments",
  authenticateToken,
  authorizeRoles(["admin", "recruiter", "jobseeker"]),
  getCandidateAssignments
);

export default router;
