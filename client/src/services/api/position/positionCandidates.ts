import axios from "axios";
import { api } from "../index";
import type {
  PaginatedCandidateResponse,
  PositionCandidateFilters,
} from "./positionCandidateTypes";

// Position Candidates API
export const getPositionCandidates = async (
  positionId: string,
  params: PositionCandidateFilters = {}
): Promise<PaginatedCandidateResponse> => {
  try {
    const queryParams = new URLSearchParams();

    // Add pagination params
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());

    // Add filter params
    if (params.search) queryParams.append("search", params.search);
    if (params.nameFilter) queryParams.append("nameFilter", params.nameFilter);
    if (params.emailFilter)
      queryParams.append("emailFilter", params.emailFilter);
    if (params.phoneFilter)
      queryParams.append("phoneFilter", params.phoneFilter);
    if (params.experienceFilter)
      queryParams.append("experienceFilter", params.experienceFilter);
    if (params.availabilityFilter)
      queryParams.append("availabilityFilter", params.availabilityFilter);
    if (params.weekendAvailabilityFilter)
      queryParams.append(
        "weekendAvailabilityFilter",
        params.weekendAvailabilityFilter
      );
    if (params.cityFilter) queryParams.append("cityFilter", params.cityFilter);
    if (params.provinceFilter)
      queryParams.append("provinceFilter", params.provinceFilter);
    if (params.onlyAvailable !== undefined)
      queryParams.append("onlyAvailable", String(params.onlyAvailable));
    if (params.sortBy) queryParams.append("sortBy", params.sortBy);
    if (params.sortOrder) queryParams.append("sortOrder", params.sortOrder);

    const response = await api.get(
      `/api/jobseekers/position-candidates/${positionId}?${queryParams.toString()}`
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch position candidates"
      );
    }
    throw error;
  }
};
