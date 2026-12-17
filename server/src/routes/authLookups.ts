import express from "express";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { parseE164 } from "../utils/phoneNumber.js";

dotenv.config();

// The two public "is it free" checks of the sign-up screen (moved out of auth.ts). They answer yes or no and never
// name the account (inbox 171).
const supabase = createClient(
  process.env.SUPABASE_URL as string,
  (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY) as string
);
const router = express.Router();

// Check if email is available
router.get("/check-email", async (req, res) => {
  try {
    const { email } = req.query;

    if (!email || typeof email !== "string") {
      return res.status(400).json({ error: "Email parameter is required" });
    }

    const emailNormalized = email.trim().toLowerCase();

    // Use existing SQL function to check if user exists by email
    const { data: userId, error } = await supabase.rpc("get_user_id_by_email", {
      user_email: emailNormalized,
    });

    if (error) {
      console.error("Error checking email availability:", error);
      return res
        .status(500)
        .json({ error: "Failed to check email availability" });
    }

    return res.json({ available: userId === null, email: emailNormalized });
  } catch (error) {
    console.error("Error checking email availability:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Check if phone number is available. A number is compared in its one stored form (+ and digits), whichever way it is
// written; the auth service keeps the digits only, the profile copy keeps the "+", so both are asked.
router.get("/check-phone", async (req, res) => {
  try {
    const { phone } = req.query;

    if (!phone || typeof phone !== "string") {
      return res.status(400).json({ error: "Phone parameter is required" });
    }

    const normalized = parseE164(phone) ?? phone;
    const forms = [normalized, normalized.replace(/^\+/, "")];
    const answers = await Promise.all(
      forms.map((form) =>
        supabase.rpc("get_user_id_by_phone", { user_phone: form })
      )
    );
    if (answers.some((a) => a.error)) {
      console.error("Error checking phone availability:", answers[0].error);
      return res
        .status(500)
        .json({ error: "Failed to check phone availability" });
    }

    const phoneExists = answers.some((a) => a.data !== null);
    return res.json({ available: !phoneExists, phone: normalized });
  } catch (error) {
    console.error("Error checking phone availability:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
