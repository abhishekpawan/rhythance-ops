import axios from "axios";
import { api, API_URL, clearCacheFor } from "../index";
import type {
  ClientData,
  ClientResponse,
  ClientPaginationParams,
  PaginatedClientResponse,
} from "./clientTypes";

export const getClient = async (id: string): Promise<ClientData> => {
  try {
    const response = await api.get(`/api/clients/${id}`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to fetch client");
    }
    throw error;
  }
};

export const getClients = async (
  params: ClientPaginationParams = {}
): Promise<PaginatedClientResponse> => {
  try {
    const url = new URL("/api/clients", API_URL);

    // Add pagination and filter parameters
    if (params.page) url.searchParams.append("page", params.page.toString());
    if (params.limit) url.searchParams.append("limit", params.limit.toString());
    if (params.searchTerm)
      url.searchParams.append("searchTerm", params.searchTerm);
    if (params.companyNameFilter)
      url.searchParams.append("companyNameFilter", params.companyNameFilter);
    if (params.shortCodeFilter)
      url.searchParams.append("shortCodeFilter", params.shortCodeFilter);
    if (params.listNameFilter)
      url.searchParams.append("listNameFilter", params.listNameFilter);
    if (params.contactFilter)
      url.searchParams.append("contactFilter", params.contactFilter);
    if (params.emailFilter)
      url.searchParams.append("emailFilter", params.emailFilter);
    if (params.mobileFilter)
      url.searchParams.append("mobileFilter", params.mobileFilter);
    if (params.paymentMethodFilter)
      url.searchParams.append(
        "paymentMethodFilter",
        params.paymentMethodFilter
      );
    if (params.paymentCycleFilter)
      url.searchParams.append("paymentCycleFilter", params.paymentCycleFilter);

    const response = await api.get(url.pathname + url.search);
    return response.data;
  } catch (error) {
    console.error("Error fetching clients:", error);
    throw error;
  }
};

export const createClient = async (
  clientData: ClientData
): Promise<ClientResponse> => {
  try {
    const response = await api.post("/api/clients", clientData);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to create client");
    }
    throw error;
  }
};

export const updateClient = async (
  id: string,
  clientData: ClientData
): Promise<ClientResponse> => {
  try {
    const response = await api.put(`/api/clients/${id}`, clientData);
    // Clear cache for this client and the clients list
    clearCacheFor(`/api/clients/${id}`);
    clearCacheFor("/api/clients");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to update client");
    }
    throw error;
  }
};

export const deleteClient = async (
  id: string
): Promise<{ success: boolean; message: string; deletedId: string }> => {
  try {
    const response = await api.delete(`/api/clients/${id}`);
    // Clear cache for clients list after deletion
    clearCacheFor("/api/clients");
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data.error || "Failed to delete client");
    }
    throw error;
  }
};
