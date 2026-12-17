import { Router } from "express";
import { authenticateToken } from "../middleware/auth.js";
import {
  apiRateLimiter,
  sensitiveRateLimiter,
  sanitizeInputs,
} from "../middleware/security.js";
import { activityLogger } from "../middleware/activityLogger.js";
import { emailNotifier } from "../middleware/emailNotifier.js";
import { submitProfileActivity } from "../services/profile.activity.js";
import { welcomeEmail } from "../services/profile.welcomeMail.js";
import {
  submitProfile,
  getProfile,
  saveProfileDraft,
  getProfileDraft,
  checkProfileEmail,
} from "../controllers/profile.controller.js";

const router = Router();

/**
 * Submit complete jobseeker profile with security measures
 * POST /api/profile/submit
 */
router.post(
  "/submit",
  authenticateToken,
  sanitizeInputs,
  // sensitiveRateLimiter,
  activityLogger({ onSuccess: submitProfileActivity }),
  emailNotifier({ onSuccessEmail: welcomeEmail }),
  submitProfile
);

/**
 * Get user profile with decrypted sensitive information
 * GET /api/profile
 */
router.get(
  "/",
  authenticateToken,
  // apiRateLimiter,
  getProfile
);

/**
 * Save partial profile data as draft
 * PUT /api/profile/draft
 */
router.put(
  "/draft",
  authenticateToken,
  sanitizeInputs,
  // apiRateLimiter,
  saveProfileDraft
);

/**
 * Get saved draft
 * GET /api/profile/draft
 */
router.get(
  "/draft",
  authenticateToken,
  // apiRateLimiter,
  getProfileDraft
);

/**
 * Check if email is available (not already in use by a jobseeker profile)
 * GET /api/profile/check-email
 */
router.get(
  "/check-email",
  authenticateToken,
  // apiRateLimiter,
  checkProfileEmail
);

export default router;
