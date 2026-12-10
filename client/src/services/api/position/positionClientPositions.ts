import axios from "axios";
import { api } from "../index";
import type {
  ClientPositionFilters,
  ClientPositionsResponse,
} from "./positionTypes";

export const getClientPositions = async (
  clientId: string,
  params: ClientPositionFilters = {}
): Promise<ClientPositionsResponse> => {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        queryParams.append(key, value.toString());
      }
    });

    const url = `/api/positions/client/${clientId}${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;

    const response = await api.get(url);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.error || "Failed to fetch client positions"
      );
    }
    throw error;
  }
};
