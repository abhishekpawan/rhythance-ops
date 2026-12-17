import axios from "axios";
import {
  api,
  API_URL,
  getAuthToken,
  handleResponse,
  clearTokenCache,
  clearRequestCache,
} from "./index";
import { toAuthApiError } from "./authErrors";

export { authErrorMessage } from "./authErrors";

// Auth API calls
export const registerUserAPI = async (
  email: string,
  password: string,
  name: string,
  phoneNumber?: string
) => {
  try {
    const response = await api.post("/api/auth/register", {
      email,
      password,
      name,
      phoneNumber,
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      // Handle specific status codes
      if (error.response.status === 400 && error.response.data.error) {
        // Usually indicates validation error or duplicate email
        throw new Error(error.response.data.error);
      } else if (error.response.status === 409) {
        // Alternative status for conflicts (e.g., duplicate email)
        throw new Error(
          error.response.data.error ||
            "An account with this email already exists"
        );
      } else if (error.response.status === 422) {
        // Unprocessable entity - often validation errors
        throw new Error(
          error.response.data.error || "Invalid registration data"
        );
      } else {
        // Generic error handling for other status codes
        throw new Error(error.response.data.error || "Registration failed");
      }
    }
    // For non-Axios errors
    throw error;
  }
};

export const loginUserAPI = async (email: string, password: string) => {
  try {
    // Clear caches before login attempt
    clearTokenCache();
    clearRequestCache();
    const response = await api.post("/api/auth/login", {
      email,
      password,
    });
    return response.data;
  } catch (error) {
    throw toAuthApiError(error, "Login failed");
  }
};

export const updatePasswordAPI = async (password: string) => {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("No authentication token available");
  }

  const response = await fetch(`${API_URL}/api/auth/update-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ password }),
  });

  return handleResponse(response);
};

export const resendVerificationEmailAPI = async (email: string) => {
  const response = await fetch(`${API_URL}/api/auth/resend-verification`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  return handleResponse(response);
};

export const sendOtpAPI = async (phoneNumber: string) => {
  try {
    const response = await api.post("/api/auth/send-verification", {
      phoneNumber,
    });
    return response.data;
  } catch (error) {
    throw toAuthApiError(error, "Failed to send verification code");
  }
};

// `userId`: the signed-in person's own id (the invited staff member's last step), so the server keeps the proof of the number
export const verifyOtpAPI = async (phoneNumber: string, code: string, userId?: string) => {
  try {
    const response = await api.post("/api/auth/verify-otp", {
      phoneNumber,
      code,
      ...(userId ? { userId } : {}),
    });
    return response.data;
  } catch (error) {
    throw toAuthApiError(error, "Invalid verification code");
  }
};

export const completeOnboardingAPI = async (password?: string, phoneNumber?: string) => {
  try {
    const response = await api.post("/api/auth/complete-onboarding", {
      password,
      phoneNumber,
    });
    return response.data;
  } catch (error) {
    throw toAuthApiError(error, "Failed to complete onboarding");
  }
};

export const checkAuthEmailAvailability = async (
  email: string
): Promise<{ available: boolean; email: string; existingUserId?: string }> => {
  try {
    const response = await api.get(`/api/auth/check-email`, {
      params: { email },
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to check email availability"
      );
    }
    throw error;
  }
};

export const checkPhoneAvailability = async (
  phone: string
): Promise<{ available: boolean; phone: string; existingUserId?: string }> => {
  try {
    const response = await api.get(`/api/auth/check-phone`, {
      params: { phone },
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to check phone availability"
      );
    }
    throw error;
  }
};

// New function for validating credentials without creating session
export const validateCredentialsAPI = async (
  email: string,
  password: string
) => {
  try {
    clearTokenCache();
    clearRequestCache();
    const response = await api.post("/api/auth/validate-credentials", {
      email,
      password,
    });
    return response.data;
  } catch (error) {
    throw toAuthApiError(error, "Credential validation failed");
  }
};

// New function for completing 2FA and creating session
export const complete2FAAPI = async (email: string, password: string, code: string) => {
  try {
    const response = await api.post("/api/auth/complete-2fa", {
      email,
      password,
      code,
    });
    return response.data;
  } catch (error) {
    throw toAuthApiError(error, "Failed to complete 2FA");
  }
};

/**
 * Called once after a jobseeker confirms their email through Supabase.
 * Triggers the welcome + employment agreement emails server-side.
 * Idempotent — the server uses a metadata flag to prevent duplicate sends.
 *
 * @param accessToken - Explicit Supabase access token to bypass axios interceptor timing issues
 */
export const sendConfirmationWelcomeEmails = async (
  accessToken?: string,
  suppressErrors: boolean = true
) => {
  try {
    const headers: Record<string, string> = {};
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    const response = await api.post("/api/auth/send-confirmation-welcome", {}, { headers });
    return response.data;
  } catch (error) {
    if (!suppressErrors) {
      throw error;
    }
    // Silently fail — this is a best-effort fire-and-forget call.
  }
};

/**
 * Called on first login when the jobseeker has not yet completed their profile.
 * Triggers the "Complete Your Account Setup" reminder email.
 * Idempotent — the server uses a metadata flag to prevent duplicate sends.
 */
export const sendFirstLoginReminder = async () => {
  try {
    const response = await api.post("/api/auth/first-login-reminder");
    return response.data;
  } catch {
    // Silently fail — this is a best-effort fire-and-forget call.
  }
};
