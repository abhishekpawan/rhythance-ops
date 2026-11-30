import { api, API_URL } from "../index";
import type { ConsentMode, ConsentAutofillField } from "./consentTypes";

// Interface for consent record with document details
export interface ConsentRecordWithDocument {
  id: string;
  document_id: string;
  consentable_id: string;
  consentable_type: "client" | "jobseeker_profile";
  status: "pending" | "completed" | "expired";
  consent_token: string;
  sent_at: string;
  completed_at?: string;
  consented_name?: string;
  ip_address?: string;
  created_at: string;
  updated_at: string;
  consent_documents: {
    id: string;
    file_name: string;
    file_path: string;
    consent_mode: ConsentMode;
    autofill_fields?: ConsentAutofillField[];
    template_id?: string | null;
    uploaded_by: string;
    created_at: string;
    updated_at: string;
    version: number;
    is_active: boolean;
  };
}

export interface ConsentRecordsPaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  statusFilter?: string;
  consentableType?: "client" | "jobseeker_profile";
}

export interface PaginatedConsentRecordsResponse {
  records: ConsentRecordWithDocument[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// Get consent records for a specific entity (jobseeker or client)
export const getConsentRecordsByEntity = async (
  consentableId: string,
  params: ConsentRecordsPaginationParams = {}
): Promise<PaginatedConsentRecordsResponse> => {
  try {
    const url = new URL(
      `/api/consent/entity-records/${consentableId}`,
      API_URL
    );

    // Add pagination and filter parameters
    if (params.page) url.searchParams.append("page", params.page.toString());
    if (params.limit) url.searchParams.append("limit", params.limit.toString());
    if (params.search) url.searchParams.append("search", params.search);
    if (params.statusFilter)
      url.searchParams.append("statusFilter", params.statusFilter);
    if (params.consentableType)
      url.searchParams.append("consentableType", params.consentableType);

    const response = await api.get(url.pathname + url.search);

    return {
      records: response.data.records,
      pagination: response.data.pagination,
    };
  } catch (error) {
    console.error("Error fetching consent records:", error);
    throw new Error("Failed to fetch consent records");
  }
};
