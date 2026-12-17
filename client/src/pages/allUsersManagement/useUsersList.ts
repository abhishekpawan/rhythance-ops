import { useCallback, useEffect } from "react";
import { AllAuthUserListResponse } from "../../types/auth";
import { getAllAuthUsersAPI } from "../../services/api/user";
import type { useUsersState } from "./useUsersState";

export function useUsersList(ctx: ReturnType<typeof useUsersState>) {
  const {
    emailFilter,
    emailVerifiedFilter,
    isAdmin,
    isRecruiter,
    managerIdFilter,
    mobileFilter,
    nameFilter,
    pagination,
    searchTerm,
    setEmailFilter,
    setEmailVerifiedFilter,
    setError,
    setLoading,
    setManagerIdFilter,
    setMobileFilter,
    setNameFilter,
    setPagination,
    setSearchTerm,
    setUserRoleFilter,
    setUsers,
    t,
    userRoleFilter,
  } = ctx;
  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const data: AllAuthUserListResponse = await getAllAuthUsersAPI({
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        nameFilter,
        emailFilter,
        mobileFilter,
        emailVerifiedFilter,
        userRoleFilter,
        managerIdFilter,
      });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : t("userManagement.errorFetchingUsers");
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pagination.page,
    pagination.limit,
    searchTerm,
    nameFilter,
    emailFilter,
    mobileFilter,
    emailVerifiedFilter,
    userRoleFilter,
    managerIdFilter,
    t,
  ]);

  useEffect(() => {
    if (!isAdmin && !isRecruiter) return;
    fetchUsers();
  }, [isAdmin, isRecruiter, fetchUsers, pagination.page]);

  // Reset to first page when filters change
  useEffect(() => {
    if (pagination.page !== 1) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
  }, [
    searchTerm,
    nameFilter,
    emailFilter,
    mobileFilter,
    emailVerifiedFilter,
    userRoleFilter,
    managerIdFilter,
  ]);

  // Pagination handlers
  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };
  const handleLimitChange = (newLimit: number) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };
  const handlePreviousPage = () => {
    if (pagination.hasPrevPage) {
      handlePageChange(pagination.page - 1);
    }
  };
  const handleNextPage = () => {
    if (pagination.hasNextPage) {
      handlePageChange(pagination.page + 1);
    }
  };
  const resetFilters = () => {
    setSearchTerm("");
    setNameFilter("");
    setEmailFilter("");
    setMobileFilter("");
    setEmailVerifiedFilter("");
    setUserRoleFilter("");
    setManagerIdFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  return {
    fetchUsers,
    handlePageChange,
    handleLimitChange,
    handlePreviousPage,
    handleNextPage,
    resetFilters,
  };
}
