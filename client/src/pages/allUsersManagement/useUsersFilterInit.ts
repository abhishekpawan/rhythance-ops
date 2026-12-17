import { useEffect } from "react";
import type { useUsersState } from "./useUsersState";

export function useUsersFilterInit(ctx: ReturnType<typeof useUsersState>) {
  const {
    location,
    setEmailFilter,
    setEmailVerifiedFilter,
    setManagerIdFilter,
    setMobileFilter,
    setNameFilter,
    setPagination,
    setSearchTerm,
    setUserRoleFilter,
  } = ctx;
  // Initialize filters from URL query params on mount (similar to JobSeekerManagement)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearchTerm(params.get("search") || "");
    setNameFilter(params.get("name") || "");
    setEmailFilter(params.get("email") || "");
    setMobileFilter(params.get("phone") || "");
    setEmailVerifiedFilter(params.get("emailVerified") || "");
    setUserRoleFilter(params.get("userRole") || "");
    setManagerIdFilter(params.get("managerId") || "");

    const pageParam = params.get("page");
    const limitParam = params.get("limit");
    if (pageParam || limitParam) {
      setPagination((prev) => ({
        ...prev,
        page: pageParam ? Math.max(1, parseInt(pageParam)) : prev.page,
        limit: limitParam ? Math.max(1, parseInt(limitParam)) : prev.limit,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  return {};
}
