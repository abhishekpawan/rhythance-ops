import { Router } from "express";
import {
  authenticateToken,
  authorizeExactRoles,
  isAdminOrRecruiter,
} from "../middleware/auth.js";
import { activityLogger } from "../middleware/activityLogger.js";
import {
  JOBSEEKER_VIEW_ROLES,
  JOBSEEKER_WRITE_ROLES,
} from "../config/jobseekerRoles.js";
import {
  authorizeJobseekerViewers,
  authorizeJobseekerWriters,
  authorizeStaffOrOwner,
} from "./jobseekerAccess.js";
import {
  activateJobseekerActivity,
  deleteJobseekerActivity,
  statusJobseekerActivity,
  updateJobseekerActivity,
} from "../services/jobseeker.activity.js";
import {
  listJobseekers,
  getJobseekerProfile,
  activateJobseeker,
  updateJobseekerStatus,
  updateJobseekerProfile,
  deleteJobseekerProfile,
  listJobseekerDrafts,
  getJobseekerDraft,
  createJobseekerDraft,
  updateJobseekerDraft,
  deleteJobseekerDraft,
  getPositionCandidates,
} from "../controllers/jobseeker.controller.js";

const router = Router();

// Apply only authentication middleware globally
router.use(authenticateToken);
// Remove the global isAdminOrRecruiter middleware and apply it to specific routes

/**
 * @route GET /api/jobseekers
 * @desc Get all jobseeker profiles (simplified view) with server-side pagination and filtering
 * @access Private (Admin, Recruiter)
 */
router.get("/", authorizeJobseekerViewers, listJobseekers);

/**
 * @route GET /api/jobseekers/:id
 * @desc Get a specific jobseeker profile (detailed view)
 * @access Public (Owner, Admin, Recruiter)
 */
router.get(
  "/profile/:id",
  authorizeStaffOrOwner(JOBSEEKER_VIEW_ROLES),
  getJobseekerProfile
);

/**
 * @route PUT /api/jobseekers/profile/:id/activate
 * @desc Explicitly update the last_activity_at timestamp to mark jobseeker as active
 * @access Public (Owner, Admin, Recruiter)
 */
router.put(
  "/profile/:id/activate",
  authorizeJobseekerViewers,
  activityLogger({ onSuccess: activateJobseekerActivity }),
  activateJobseeker
);

/**
 * @route PUT /api/jobseekers/:id/status
 * @desc Update a jobseeker profile status
 * @access Public (Owner, Admin, Recruiter)
 */
router.put(
  "/profile/:id/status",
  authorizeStaffOrOwner(JOBSEEKER_VIEW_ROLES),
  activityLogger({ onSuccess: statusJobseekerActivity }),
  updateJobseekerStatus
);

/**
 * @route PUT /api/jobseekers/:id/update
 * @desc Update a jobseeker profile
 * @access Public (Owner, Admin, Recruiter)
 */
router.put(
  "/profile/:id/update",
  authorizeStaffOrOwner(JOBSEEKER_WRITE_ROLES),
  activityLogger({ onSuccess: updateJobseekerActivity }),
  updateJobseekerProfile
);

/**
 * @route DELETE /api/jobseekers/:id
 * @desc Delete a specific jobseeker profile
 * @access Private (Admin, Recruiter)
 */
router.delete(
  "/profile/:id",
  authenticateToken,
  authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"]),
  activityLogger({ onSuccess: deleteJobseekerActivity }),
  deleteJobseekerProfile
);

/**
 * @route GET /api/jobseekers/drafts
 * @desc Get all jobseeker profile drafts with pagination and filtering
 * @access Private (Admin, Recruiter)
 */
router.get("/drafts", authorizeJobseekerWriters, listJobseekerDrafts);

/**
 * @route GET /api/jobseekers/drafts/:id
 * @desc Get a specific jobseeker profile draft
 * @access Private (Admin, Recruiter)
 */
router.get("/drafts/:id", authorizeJobseekerWriters, getJobseekerDraft);

/**
 * @route POST /api/jobseekers/drafts
 * @desc Create a new jobseeker profile draft
 * @access Public (Owner, Admin, Recruiter)
 */
router.post("/drafts", authorizeJobseekerWriters, createJobseekerDraft);

/**
 * @route PUT /api/jobseekers/drafts/:id
 * @desc Update a jobseeker profile draft
 * @access Private (Admin, Recruiter)
 */
router.put(
  "/drafts/:id",
  authorizeStaffOrOwner(JOBSEEKER_WRITE_ROLES),
  updateJobseekerDraft
);

/**
 * @route DELETE /api/jobseekers/drafts/:id
 * @desc Delete a jobseeker profile draft
 * @access Private (Admin, Recruiter)
 */
router.delete("/drafts/:id", authorizeJobseekerWriters, deleteJobseekerDraft);

/**
 * @route GET /api/jobseekers/position-candidates/:positionId
 * @desc Get candidates for a specific position using vector similarity matching
 * @access Private (Admin, Recruiter)
 * @param {string} positionId - The ID of the position to find candidates for
 * @query {number} page - Page number for pagination (default: 1)
 * @query {number} limit - Number of candidates per page (default: 10)
 * @query {string} search - Search term for name, email, phone, experience, or bio
 * @query {string} nameFilter - Filter by candidate name
 * @query {string} emailFilter - Filter by candidate email
 * @query {string} phoneFilter - Filter by candidate phone number
 * @query {string} experienceFilter - Filter by candidate experience level
 * @query {string} availabilityFilter - Filter by availability (Full-Time, Part-Time)
 * @query {string} weekendAvailabilityFilter - Filter by weekend availability (true/false)
 * @query {string} cityFilter - Filter by candidate city
 * @query {string} provinceFilter - Filter by candidate province
 * @query {string} onlyAvailable - Show only available candidates (true/false)
 * @query {string} sortBy - Sort by field (similarity, name, experience)
 * @query {string} sortOrder - Sort order (asc, desc)
 * @returns {object} Paginated list of candidates with similarity scores and availability status
 *
 * @example
 * GET /api/jobseekers/position-candidates/123?page=1&limit=10&onlyAvailable=true&sortBy=similarity
 *
 * Response:
 * {
 *   "candidates": [...],
 *   "pagination": { "page": 1, "limit": 10, "total": 150, "totalFiltered": 25, ... },
 *   "positionId": "123",
 *   "position": { "id": "123", "title": "Software Developer", ... },
 *   "filters": { ... }
 * }
 */
router.get(
  "/position-candidates/:positionId",
  isAdminOrRecruiter,
  getPositionCandidates
);

export default router;
