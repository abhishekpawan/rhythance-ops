import { Router } from "express";
import {
  authenticateToken,
  authorizeExactRoles,
  authorizeRoles,
} from "../middleware/auth.js";
import { sanitizeInputs } from "../middleware/security.js";
import { CLIENT_WRITE_ROLES } from "../config/clientRoles.js";
import {
  getClients,
  getClientDrafts,
  getClientById,
  createClient,
  updateClient,
  saveClientDraft,
  getLatestClientDraft,
  deleteClient,
  createClientDraft,
  getClientDraftById,
  deleteClientDraft,
} from "../controllers/client.controller.js";
import {
  createClientActivity,
  updateClientActivity,
  saveDraftActivity,
  deleteClientActivity,
  createDraftActivity,
  deleteDraftActivity,
} from "./client.activity.js";

const router = Router();

/**
 * Get all clients with pagination and filtering
 * GET /api/clients
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  getClients
);

/**
 * Get all client drafts with pagination and filtering
 * GET /api/clients/drafts
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/drafts",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  getClientDrafts
);

/**
 * Get client by ID
 * GET /api/clients/:id
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  getClientById
);

/**
 * Create a new client
 * POST /api/clients
 * @access Private (Admin, Recruiter Manager, Accountant Manager, Recruiter Director)
 */
router.post(
  "/",
  authenticateToken,
  authorizeExactRoles(CLIENT_WRITE_ROLES),
  sanitizeInputs,
  createClientActivity,
  createClient
);

/**
 * Update an existing client
 * PUT /api/clients/:id
 * @access Private (Admin, Recruiter Manager, Accountant Manager, Recruiter Director)
 */
router.put(
  "/:id",
  authenticateToken,
  authorizeExactRoles(CLIENT_WRITE_ROLES),
  sanitizeInputs,
  updateClientActivity,
  updateClient
);

/**
 * Save client draft
 * PUT /api/clients/draft/:id
 * @access Private (Admin, Recruiter Manager, Accountant Manager, Recruiter Director)
 */
router.put(
  "/draft/:id?",
  authenticateToken,
  authorizeExactRoles(CLIENT_WRITE_ROLES),
  sanitizeInputs,
  saveDraftActivity,
  saveClientDraft
);

/**
 * Get latest client draft
 * GET /api/clients/draft
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/draft",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  getLatestClientDraft
);

/**
 * Delete a client
 * DELETE /api/clients/:id
 * @access Private (Admin only)
 */
router.delete(
  "/:id",
  authenticateToken,
  authorizeExactRoles(["admin", "recruiter_manager", "recruiter_director"]),
  deleteClientActivity,
  deleteClient
);

/**
 * Create a new client draft
 * POST /api/clients/draft
 * @access Private (Admin, Recruiter Manager, Accountant Manager, Recruiter Director)
 */
router.post(
  "/draft",
  authenticateToken,
  authorizeExactRoles(CLIENT_WRITE_ROLES),
  sanitizeInputs,
  createDraftActivity,
  createClientDraft
);

/**
 * Get client draft by ID
 * GET /api/clients/draft/:id
 * @access Private (Admin, Recruiter)
 */
router.get(
  "/draft/:id",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  // apiRateLimiter,
  getClientDraftById
);

/**
 * Delete a client draft
 * DELETE /api/clients/draft/:id
 * @access Private (Admin, Recruiter Manager, Accountant Manager, Recruiter Director)
 */
router.delete(
  "/draft/:id",
  authenticateToken,
  authorizeExactRoles(CLIENT_WRITE_ROLES),
  deleteDraftActivity,
  deleteClientDraft
);

export default router;
