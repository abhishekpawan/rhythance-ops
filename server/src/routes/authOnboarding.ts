import express from "express";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { activityLogger } from "../middleware/activityLogger.js";
import {
  mayPinFirstNumber,
  recordVerifiedSession,
  sessionIdFromToken,
} from "../services/staffTwoFactor.js";
import { PROOF_KEY, provenPhone } from "../services/phoneProof.js";
import { parseE164 } from "../utils/phoneNumber.js";

dotenv.config();

// The invited staff member's last step (moved out of auth.ts, inbox 169). Only for an account that was invited, has not
// finished onboarding and has no pinned number; the number is pinned only after a code proved it (verify-otp).
const supabase = createClient(
  process.env.SUPABASE_URL as string,
  (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY) as string
);
const router = express.Router();

const reject = (
  res: express.Response,
  status: number,
  error: string,
  code: string
) => res.status(status).json({ error, code });

// Complete onboarding: set password (if provided), pin the proven phone number and mark onboarding complete
router.post(
  "/complete-onboarding",
  authenticateToken,
  authorizeRoles(["admin", "recruiter"]),
  activityLogger({
    onSuccess: (req) => {
      const user = req.user;
      const userName = user?.user_metadata?.name || user?.email || "Unknown";
      return {
        actionType: "complete_onboarding",
        actionVerb: "completed",
        primaryEntityType: "user",
        primaryEntityId: user?.id,
        primaryEntityName: userName,
        displayMessage: `${userName} completed onboarding`,
        category: "user_management",
        priority: "normal",
        metadata: {
          hasPassword: !!req.body.password,
          hasPhone: !!req.body.phoneNumber,
          userType: user?.user_metadata?.user_type || "unknown",
        },
      };
    },
  }),
  async (req, res) => {
    try {
      const { password, phoneNumber: phoneNumberRaw } = (req.body ?? {}) as {
        password?: string;
        phoneNumber?: string;
      };

      // Get current user from auth middleware
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { data: current, error: getErr } =
        await supabase.auth.admin.getUserById(userId);
      if (getErr || !current?.user) {
        return res.status(400).json({ error: "Failed to load user" });
      }
      const account = current.user;

      // Everyone else, a staff account that already has a number included, is refused
      if (!mayPinFirstNumber(account)) {
        return reject(
          res,
          403,
          "Onboarding is only for an invited account that has not finished it",
          "ONBOARDING_NOT_ALLOWED"
        );
      }

      if (!phoneNumberRaw) {
        return reject(res, 400, "Phone number is required", "PHONE_REQUIRED");
      }
      const phoneNumber = parseE164(phoneNumberRaw);
      if (!phoneNumber) {
        return reject(res, 400, "Invalid phone number", "INVALID_PHONE");
      }
      // Only the number a code was entered for (verify-otp with this account's own session)
      if (provenPhone(account) !== phoneNumber) {
        return reject(
          res,
          400,
          "Verify this phone number with a code first",
          "PHONE_NOT_VERIFIED"
        );
      }

      // Update password if provided
      if (password && password.length >= 8) {
        const { error: passErr } = await supabase.auth.admin.updateUserById(
          userId,
          { password }
        );
        if (passErr) {
          return res.status(400).json({ error: "Failed to set password" });
        }
      }

      const updatedMeta = {
        ...(account.user_metadata || {}),
        onboarding_complete: true,
        phone_verified: true,
        phoneNumber,
      };

      // Update phone field and metadata (two calls as required by API)
      await supabase.auth.admin.updateUserById(userId, {
        phone: phoneNumber,
      });
      // This number becomes the one their phone code is checked against (changing it later is not possible from
      // here), and this session counts as verified: they proved the number with a code on the previous screen.
      const { error: metaErr } = await supabase.auth.admin.updateUserById(
        userId,
        {
          user_metadata: updatedMeta,
          app_metadata: { twofa_phone: phoneNumber, [PROOF_KEY]: null },
        }
      );
      if (metaErr) {
        return res.status(400).json({ error: "Failed to update profile" });
      }
      const sessionId = sessionIdFromToken(
        String(req.headers.authorization ?? "").split(" ")[1] ?? ""
      );
      if (sessionId) {
        await recordVerifiedSession(userId, sessionId).catch((e) =>
          console.error("Onboarding session record error:", e)
        );
      }

      return res.status(200).json({ success: true });
    } catch (e) {
      console.error("Complete onboarding error:", e);
      return res.status(500).json({ error: "Failed to complete onboarding" });
    }
  }
);

export default router;
