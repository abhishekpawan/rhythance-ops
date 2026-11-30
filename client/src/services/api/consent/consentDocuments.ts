import { api, API_URL } from "../index";
import type { ConsentDocument, ConsentRecord } from "./consentTypes";

export interface ConsentDocumentPaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  fileNameFilter?: string;
  uploaderFilter?: string;
  statusFilter?: string;
  recipientTypeFilter?: string;
  dateFilter?: string;
}

export interface ConsentRecordPaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  statusFilter?: string;
  typeFilter?: string;
  nameFilter?: string;
  dateFilter?: string;
}

// Removed RecipientSelectionParams - no longer needed

// Response interfaces
export interface PaginatedConsentDocumentResponse {
  documents: ConsentDocument[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalFiltered: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface PaginatedConsentRecordResponse {
  document: ConsentDocument;
  records: ConsentRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalFiltered: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

/**
 * Get all consent documents with pagination and filtering
 */
export const getConsentDocuments = async (
  params: ConsentDocumentPaginationParams = {}
): Promise<PaginatedConsentDocumentResponse> => {
  try {
    const url = new URL("/api/consent/documents", API_URL);

    // Add pagination and filter parameters
    if (params.page) url.searchParams.append("page", params.page.toString());
    if (params.limit) url.searchParams.append("limit", params.limit.toString());
    if (params.search) url.searchParams.append("search", params.search);
    if (params.fileNameFilter)
      url.searchParams.append("fileNameFilter", params.fileNameFilter);
    if (params.uploaderFilter)
      url.searchParams.append("uploaderFilter", params.uploaderFilter);
    if (params.statusFilter)
      url.searchParams.append("statusFilter", params.statusFilter);
    if (params.recipientTypeFilter)
      url.searchParams.append(
        "recipientTypeFilter",
        params.recipientTypeFilter
      );
    if (params.dateFilter)
      url.searchParams.append("dateFilter", params.dateFilter);

    const response = await api.get(url.pathname + url.search);
    return response.data;
  } catch (error) {
    console.error("Error fetching consent documents:", error);
    throw error;
  }
};

/**
 * Get consent records for a specific document with pagination and filtering
 */
export const getConsentRecords = async (
  documentId: string,
  params: ConsentRecordPaginationParams = {}
): Promise<PaginatedConsentRecordResponse> => {
  try {
    const url = new URL(`/api/consent/records/${documentId}`, API_URL);

    // Add pagination and filter parameters
    if (params.page) url.searchParams.append("page", params.page.toString());
    if (params.limit) url.searchParams.append("limit", params.limit.toString());
    if (params.search) url.searchParams.append("search", params.search);
    if (params.statusFilter)
      url.searchParams.append("statusFilter", params.statusFilter);
    if (params.typeFilter)
      url.searchParams.append("typeFilter", params.typeFilter);
    if (params.nameFilter)
      url.searchParams.append("nameFilter", params.nameFilter);
    if (params.dateFilter)
      url.searchParams.append("dateFilter", params.dateFilter);

    const response = await api.get(url.pathname + url.search);
    return response.data;
  } catch (error) {
    console.error("Error fetching consent records:", error);
    throw error;
  }
};
