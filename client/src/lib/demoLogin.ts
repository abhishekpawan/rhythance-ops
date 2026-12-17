import { supabase } from "./supabaseClient";

// Demo only: this file exists on multiple-login-demo and public-main, never on the four production branches
// (docs/automated-tasks/sync-commit-to-production-branches.md, 3a). Moved out of lib/auth.ts unchanged.
// Demo login function - bypasses normal login flow for demo users
// Note: All demo users must have the same password: 'Demo@123'
// If you need to change this, update the DEMO_PASSWORD constant below
export const demoLogin = async (email: string) => {
  // Demo password for all demo accounts
  // IMPORTANT: Ensure all demo users (admin@email.com, recruiter@email.com, jobseeker@email.com)
  // have this password set in Supabase
  const DEMO_PASSWORD = "Demo@123";

  try {
    // Use the server-side login endpoint instead of direct Supabase call
    // This avoids database schema query issues
    const { loginUserAPI } = await import("../services/api/auth");
    const result = await loginUserAPI(email, DEMO_PASSWORD);

    if (!result.user || !result.session) {
      throw new Error("Failed to create demo session");
    }

    // Set the session in Supabase client
    await supabase.auth.setSession({
      access_token: result.session.access_token,
      refresh_token: result.session.refresh_token,
    });

    return {
      user: result.user,
      session: result.session,
      emailVerified: true,
    };
  } catch (error) {
    console.error("Demo login error:", error);
    throw error;
  }
};
