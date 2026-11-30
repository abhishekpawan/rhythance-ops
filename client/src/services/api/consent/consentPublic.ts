import axios from "axios";
import { API_URL } from "../index";

// Public consent API functions (no authentication required)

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
    throw new Error("Failed to view consent document");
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
    throw new Error("Failed to submit consent");
  }
};
