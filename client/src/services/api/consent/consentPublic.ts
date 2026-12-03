import axios from "axios";
import { API_URL } from "../index";

// Public consent API functions (no authentication required)

/**
 * A failed call to a public consent endpoint. `message` is the generic English text these calls always threw (the
 * onboarding page shows it as it is); `status` and `serverMessage` are what the server answered, so the signing page can
 * say which failure it was (R-7b step 4, inbox 109 b).
 */
export class ConsentPublicError extends Error {
  status?: number;
  serverMessage?: string;
  constructor(message: string, error: unknown) {
    super(message);
    if (axios.isAxiosError(error)) {
      this.status = error.response?.status;
      const said = error.response?.data?.error;
      if (typeof said === "string") this.serverMessage = said;
    }
  }
}

/**
 * View consent document using token
 */
export const viewConsentByToken = async (token: string) => {
  try {
    const response = await axios.get(
      `${API_URL}/api/consent/view?token=${token}`
    );
    return response.data;
  } catch (error) {
    console.error("Error viewing consent:", error);
    throw new ConsentPublicError("Failed to view consent document", error);
  }
};

/**
 * Submit consent using token
 */
export const submitConsent = async (token: string, consentedName: string) => {
  try {
    const response = await axios.post(`${API_URL}/api/consent/submit`, {
      token,
      consentedName,
    });
    return response.data;
  } catch (error) {
    console.error("Error submitting consent:", error);
    throw new ConsentPublicError("Failed to submit consent", error);
  }
};
