import express from "express";
import { staffSessionGate } from "../services/staffTwoFactor.js";
import { supabase } from "./auth.supabase.js";

const router = express.Router();

// Reset password
router.post("/reset-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    // Make sure we have the right clientURL with http/https
    const clientURL = process.env.CLIENT_URL || "http://localhost:5173";

    // Ensure the clientURL doesn't have a trailing slash before appending the path
    const redirectURL = clientURL.endsWith("/")
      ? `${clientURL}reset-password`
      : `${clientURL}/reset-password`;

    // Send password reset email with redirect
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectURL,
    });

    if (error) {
      console.error("Password reset email error:", error);
      return res.status(400).json({ error: error.message });
    }

    return res.status(200).json({
      message: "Password reset email sent. Please check your inbox.",
    });
  } catch (error) {
    console.error("Password reset error:", error);
    return res
      .status(500)
      .json({ error: "Failed to send reset password email" });
  }
});

// Update password
router.post("/update-password", async (req, res) => {
  try {
    const { password } = req.body;
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!password) {
      return res.status(400).json({ error: "New password is required" });
    }

    // Check if we have a token
    if (!token) {
      return res
        .status(401)
        .json({ error: "Authentication token is required for password reset" });
    }

    // Get user ID from the token
    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError) {
      console.error("User validation error:", userError);
      return res.status(401).json({ error: "Invalid or expired reset token" });
    }

    if (!userData.user) {
      console.error("No user found with token");
      return res.status(401).json({ error: "User not found" });
    }

    // A staff session needs its phone code like on every other staff endpoint (inbox 171)
    const gate = await staffSessionGate(
      userData.user,
      token,
      req.originalUrl.split("?")[0]
    );
    if (gate === "refuse") {
      return res.status(401).json({
        error: "Phone verification required",
        code: "TWO_FACTOR_REQUIRED",
      });
    }
    if (gate === "unavailable") {
      return res
        .status(503)
        .json({ error: "Could not check the sign-in, try again" });
    }

    // Try with service role first (most reliable)
    try {
      const { error } = await supabase.auth.admin.updateUserById(
        userData.user.id,
        { password }
      );

      if (!error) {
        return res.status(200).json({
          message: "Password updated successfully",
        });
      }

      // If service role update failed, log the error and try fallback
      console.error("Admin update failed:", error);
    } catch (adminError) {
      console.error("Admin client error:", adminError);
    }

    // Fallback to user context update
    try {
      const { error: userUpdateError } = await supabase.auth.updateUser({
        password,
      });

      if (userUpdateError) {
        console.error("User update error:", userUpdateError);
        return res.status(400).json({ error: userUpdateError.message });
      }

      return res.status(200).json({
        message: "Password updated successfully",
      });
    } catch (userClientError) {
      console.error("User client error:", userClientError);
      return res
        .status(500)
        .json({ error: "Password update failed with user token" });
    }
  } catch (error) {
    console.error("Update password error:", error);
    return res.status(500).json({ error: "Failed to update password" });
  }
});

export default router;
