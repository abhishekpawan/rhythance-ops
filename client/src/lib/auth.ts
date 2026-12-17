import { supabase } from "./supabaseClient";
import type { User } from "@supabase/supabase-js";
import { VerificationStatus } from "../contexts/AuthContext";
import {
  complete2FAAPI,
  registerUserAPI,
  resendVerificationEmailAPI,
  updatePasswordAPI,
  validateCredentialsAPI,
} from "../services/api/auth";

// The role rules live in roles.ts; every name is still exported from here, so imports did not change.
export * from "./roles";

// Get jobseeker profile verification status
export async function getJobseekerVerificationStatus(
  userId: string | undefined
): Promise<VerificationStatus> {
  if (!userId) return "not_created";

  try {
    const { data: profile, error } = await supabase
      .from("jobseeker_profiles")
      .select("verification_status, rejection_reason")
      .eq("user_id", userId)
      .single();

    if (error || !profile) {
      return "not_created";
    }

    return (profile.verification_status as VerificationStatus) || "pending";
  } catch (error) {
    console.error("Error fetching verification status:", error);
    return "not_created";
  }
}

// Register a new user
export const registerUser = async (
  email: string,
  password: string,
  name: string,
  phoneNumber?: string
) => {
  // Use the API endpoint instead of direct Supabase call
  const response = await registerUserAPI(email, password, name, phoneNumber);
  return response;
};

// New function: Validate credentials for 2FA flow
export const validateCredentials = async (email: string, password: string) => {
  const result = await validateCredentialsAPI(email, password);

  // Check if email is verified from the response
  const isEmailVerified =
    result.emailVerified !== false && result.user?.email_confirmed_at;

  // Only set session if email is verified
  if (!result.requiresTwoFactor && isEmailVerified) {
    // For non-recruiters with verified email, we get a session back - set it in Supabase
    if (result.session) {
      await supabase.auth.setSession({
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
      });
    }
  }

  return result;
};

// New function: Complete 2FA and create session
export const complete2FA = async (
  email: string,
  password: string,
  code: string
) => {
  // The server checks the phone code itself and only then returns a session
  const result = await complete2FAAPI(email, password, code);

  if (result.session) {
    await supabase.auth.setSession({
      access_token: result.session.access_token,
      refresh_token: result.session.refresh_token,
    });
  }

  return result;
};

// Logout user
export const logoutUser = async () => {
  try {
    // End this device's session only: the default (global) also signed the person out on every other device
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;

    // Clear any localStorage items that might contain auth data
    localStorage.removeItem("supabase.auth.token");

    // Clear any potential session cookies
    document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });

    // Force reload to clear any in-memory state
    window.location.reload();
  } catch (error) {
    console.error("Logout error:", error);
    throw error;
  }
};

// Get current user
export const getCurrentUser = async (): Promise<User | null> => {
  const { data } = await supabase.auth.getUser();
  return data.user;
};

// Reset password request (sends email)
export const resetPassword = async (email: string) => {
  // Ensure the origin doesn't have a trailing slash before appending the path
  const origin = window.location.origin;
  const redirectURL = origin.endsWith("/")
    ? `${origin}reset-password`
    : `${origin}/reset-password`;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectURL,
  });

  if (error) throw error;
};

// Update password with reset token
export const updatePasswordWithResetToken = async (password: string) => {
  // First check if we have an active session (most likely case when link clicked)
  const { data: sessionData } = await supabase.auth.getSession();

  if (sessionData.session) {
    const { error: directError } = await supabase.auth.updateUser({ password });

    if (!directError) {
      return { success: true };
    }

    const result = await updatePasswordAPI(password);
    return { success: true, ...result };
  }

  const hashParams = new URLSearchParams(window.location.hash.substring(1));
  const accessToken = hashParams.get("access_token");

  // Also check query parameters (direct from email link)
  const queryParams = new URLSearchParams(window.location.search);
  const recoveryToken = queryParams.get("token");

  // Handle case where we have access token in the hash (post Supabase redirect)
  if (accessToken) {
    await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: hashParams.get("refresh_token") || "",
    });

    // directly first: the server route needs a staff session's phone code, which a reset link has not
    const { error: hashDirectError } = await supabase.auth.updateUser({
      password,
    });
    if (!hashDirectError) {
      return { success: true };
    }

    const result = await updatePasswordAPI(password);
    return { success: true, ...result };
  }

  // Handle case where we have a direct token from the URL
  if (recoveryToken) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: recoveryToken,
      type: "recovery",
    });

    if (error) {
      throw new Error(
        "Invalid or expired token. Please request a new reset link."
      );
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) throw updateError;

    return { success: true };
  }

  // Last resort - try direct password update if we somehow have a session
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;

  return { success: true };
};

// Resend verification email - using server API
export const resendVerificationEmail = async (email: string) => {
  try {
    return await resendVerificationEmailAPI(email);
  } catch (error) {
    console.error("Resend verification error:", error);
    throw error;
  }
};

// Check auth state changes
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  const { data } = supabase.auth.onAuthStateChange((_, session) => {
    callback(session?.user || null);
  });

  return data.subscription.unsubscribe;
};

