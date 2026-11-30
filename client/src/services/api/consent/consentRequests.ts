import axios from "axios";
import { api, clearCacheFor } from "../index";
import type {
  ConsentMode,
  ConsentAutofillField,
  ConsentDocument,
} from "./consentTypes";

// Request interfaces
export interface CreateConsentRequestData {
  fileName: string;
  filePath: string;
  recipientIds: string[];
  recipientType: "client" | "jobseeker_profile";
  consentMode?: ConsentMode;
  templateId?: string;
  autofillFields?: ConsentAutofillField[];
}

export interface ConsentRequestResponse {
  success: boolean;
  message: string;
  document: ConsentDocument;
  recordCount: number;
}

export interface ResendConsentResponse {
  success: boolean;
  message: string;
  resentCount: number;
}

/**
 * Create a new consent request
 */
export const createConsentRequest = async (
  requestData: CreateConsentRequestData
): Promise<ConsentRequestResponse> => {
  try {
    const response = await api.post("/api/consent/request", requestData);
    // Clear cache for consent documents list
    clearCacheFor("/api/consent/documents");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to create consent request"
      );
    }
    throw error;
  }
};

/**
 * Resend consent emails
 */
export const resendConsentEmails = async (
  recordIds: string[]
): Promise<ResendConsentResponse> => {
  try {
    const response = await api.post("/api/consent/resend", { recordIds });
    // Clear cache for related consent records
    clearCacheFor("/api/consent/records");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to resend consent emails"
      );
    }
    throw error;
  }
};

// Removed ClientsResponse and JobseekersResponse - using existing APIs directly
