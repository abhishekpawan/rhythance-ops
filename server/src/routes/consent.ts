import { Router } from "express";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { sanitizeInputs } from "../middleware/security.js";
import {
  listTemplates,
  createTemplate,
  deleteTemplate,
  listDocuments,
  listRecords,
  createRequest,
  resendRequest,
  viewConsent,
  submitConsent,
  listEntityRecords,
  getOnboardingConsent,
} from "../controllers/consent.controller.js";
import { requireSuperAdmin } from "./consent.access.js";
import { requestMail, resendMail } from "./consent.mail.js";
import {
  requestActivity,
  resendActivity,
  submitActivity,
  signActivity,
} from "./consent.activity.js";

const router = Router();

/**
 * Get consent autofill templates
 * GET /api/consent/templates
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/templates",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  listTemplates
);

/**
 * Create consent autofill template
 * POST /api/consent/templates
 * @access Private (Admin)
 */
router.post(
  "/templates",
  authenticateToken,
  authorizeRoles(["admin"]),
  sanitizeInputs,
  createTemplate
);

/**
 * Delete consent autofill template
 * DELETE /api/consent/templates/:templateId
 * @access Private (Admin)
 */
router.delete(
  "/templates/:templateId",
  authenticateToken,
  authorizeRoles(["admin"]),
  sanitizeInputs,
  deleteTemplate
);

/**
 * Get all consent documents with pagination and filtering
 * GET /api/consent/documents
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/documents",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  listDocuments
);

/**
 * Get consent records for a specific document with pagination and filtering
 * GET /api/consent/records/:documentId
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/records/:documentId",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  listRecords
);

/**
 * Create a new consent request
 * POST /api/consent/request
 * @access Private (Super Admin only)
 */
router.post(
  "/request",
  authenticateToken,
  requireSuperAdmin,
  sanitizeInputs,
  requestMail,
  requestActivity,
  createRequest
);

/**
 * Resend consent emails
 * POST /api/consent/resend
 * @access Private (Admin, Recruiter)
 */
router.post(
  "/resend",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  sanitizeInputs,
  resendMail,
  resendActivity,
  resendRequest
);

/**
 * View consent document (Public endpoint)
 * GET /api/consent/view?token=<consent_token>
 * @access Public
 */
router.get(
  "/view", // apiRateLimiter,
  viewConsent
);

/**
 * Submit consent (Public endpoint)
 * POST /api/consent/submit
 * @access Public
 */
router.post(
  "/submit",
  // apiRateLimiter,
  sanitizeInputs,
  submitActivity,
  signActivity,
  submitConsent
);

// Get consent records by consentable_id (for jobseeker profile or client view)
router.get(
  "/entity-records/:consentableId",
  authenticateToken,
  listEntityRecords
);

// Removed /clients and /jobseekers endpoints - now using existing client and jobseeker APIs

/**
 * Get or create jobseeker onboarding consent (employment agreement)
 * GET /api/consent/jobseeker-onboarding-consent
 * @access Authenticated jobseekers only
 */
router.get(
  "/jobseeker-onboarding-consent",
  authenticateToken,
  getOnboardingConsent
);

export default router;
