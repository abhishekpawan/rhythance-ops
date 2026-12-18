import { Router, Request, Response } from "express";
import { authenticateToken } from "../../middleware/auth.js";
import {
  isSupportAgent,
  isSupportSharedViewer,
} from "../../services/support.permissions.js";

const router = Router();

/**
 * GET /api/support/me
 * What the signed-in person may do in the support module, decided by the server (superadmin role, or a staff
 * account listed in the support team emails setting), so the support pages show the matching view.
 */
router.get("/me", authenticateToken, (req: Request, res: Response) => {
  const isAgent = isSupportAgent(req.user);
  return res.json({
    success: true,
    isAgent,
    canViewShared: isAgent || isSupportSharedViewer(req.user),
  });
});

export default router;
