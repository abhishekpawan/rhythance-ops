import { useCallback } from "react";
import {
  PositionPaginationParams,
  getPositions,
} from "../../../services/api/position";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { createPositionManagementConvert } from "./createPositionManagementConvert";

export function usePositionManagementFetch(
  ctx: ReturnType<typeof usePositionManagementState> &
    ReturnType<typeof createPositionManagementConvert>
) {
  const {
    clientFilter,
    convertToCamelCase,
    dateFilter,
    employmentTermFilter,
    employmentTypeFilter,
    experienceFilter,
    locationFilter,
    pagination,
    positionCategoryFilter,
    positionIdFilter,
    positionNumberFilter,
    searchTerm,
    setError,
    setLoading,
    setPagination,
    setPositions,
    showOnPortalFilter,
    t,
    titleFilter,
  } = ctx;
  // Simplified fetch function - all filtering is now server-side
  const fetchPositions = useCallback(async () => {
    try {
      console.log("Fetching positions...");
      setLoading(true);

      const params: PositionPaginationParams = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        positionIdFilter,
        positionNumberFilter,
        titleFilter,
        clientFilter,
        locationFilter,
        employmentTermFilter,
        employmentTypeFilter,
        positionCategoryFilter,
        experienceFilter,
        showOnPortalFilter,
        dateFilter,
      };

      const data = await getPositions(params);

      const convertedPositions = data.positions.map((position) =>
        convertToCamelCase(position as unknown as Record<string, unknown>)
      );
      setPositions(convertedPositions);
      setPagination(data.pagination);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("positionManagement.messages.failedToFetchPositions");
      console.error("Error fetching positions:", err);
      setError(errorMessage);

      // Show more detailed error info in console
      if (err instanceof Error) {
        console.error("Error details:", {
          message: err.message,
          stack: err.stack,
          name: err.name,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [
    pagination.page,
    pagination.limit,
    searchTerm,
    positionIdFilter,
    positionNumberFilter,
    titleFilter,
    clientFilter,
    locationFilter,
    employmentTermFilter,
    employmentTypeFilter,
    positionCategoryFilter,
    experienceFilter,
    showOnPortalFilter,
    dateFilter,
  ]);

  return { fetchPositions };
}
