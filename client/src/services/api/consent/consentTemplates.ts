import axios from "axios";
import { api, API_URL, clearCacheFor } from "../index";
import type { ConsentAutofillField, ConsentTemplate } from "./consentTypes";

export interface ConsentTemplateParams {
  search?: string;
  includeInactive?: boolean;
}

export interface CreateConsentTemplateData {
  templateName: string;
  templateDescription?: string;
  fileName: string;
  filePath: string;
  fieldMappings: ConsentAutofillField[];
  isActive?: boolean;
}

export interface ConsentTemplateListResponse {
  templates: ConsentTemplate[];
}

export interface ConsentTemplateCreateResponse {
  success: boolean;
  message: string;
  template: ConsentTemplate;
}

export interface ConsentTemplateDeleteResponse {
  success: boolean;
  message: string;
  deletedId: string;
}

/**
 * Get consent autofill templates
 */
export const getConsentTemplates = async (
  params: ConsentTemplateParams = {}
): Promise<ConsentTemplateListResponse> => {
  try {
    const url = new URL("/api/consent/templates", API_URL);
    if (params.search) url.searchParams.append("search", params.search);
    if (params.includeInactive)
      url.searchParams.append("includeInactive", "true");

    const response = await api.get(url.pathname + url.search);
    return response.data;
  } catch (error) {
    console.error("Error fetching consent templates:", error);
    throw error;
  }
};

/**
 * Create consent autofill template
 */
export const createConsentTemplate = async (
  requestData: CreateConsentTemplateData
): Promise<ConsentTemplateCreateResponse> => {
  try {
    const response = await api.post("/api/consent/templates", requestData);
    // the lists of templates (the template page's and the create page's) must be read again
    clearCacheFor("/api/consent/templates");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to create consent template"
      );
    }
    throw error;
  }
};

/**
 * Delete consent autofill template
 */
export const deleteConsentTemplate = async (
  templateId: string
): Promise<ConsentTemplateDeleteResponse> => {
  try {
    const response = await api.delete(`/api/consent/templates/${templateId}`);
    clearCacheFor("/api/consent/templates");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to delete consent template"
      );
    }
    throw error;
  }
};
