import { useEffect, useCallback } from "react";
import { getJobseekerProfiles } from "../../../services/api/jobseeker";
import type { useSinPermitState } from "./useSinPermitState";

export function useSinPermitData(ctx: ReturnType<typeof useSinPermitState>) {
  const {
    emailFilter,
    isAdmin,
    isRecruiter,
    location,
    nameFilter,
    navigate,
    pagination,
    phoneFilter,
    searchTerm,
    setEmailFilter,
    setError,
    setLoading,
    setMessage,
    setNameFilter,
    setPagination,
    setPhoneFilter,
    setProfiles,
    setSearchTerm,
    setSinExpiryFilter,
    setSinExpiryStatusFilter,
    setSinNumberFilter,
    setWorkPermitExpiryFilter,
    setWorkPermitExpiryStatusFilter,
    setWorkPermitUciFilter,
    sinExpiryFilter,
    sinExpiryStatusFilter,
    sinNumberFilter,
    workPermitExpiryFilter,
    workPermitExpiryStatusFilter,
    workPermitUciFilter,
  } = ctx;
  // Initialize filters from query params on mount
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setNameFilter(params.get("name") || "");
    setEmailFilter(params.get("email") || "");
    setPhoneFilter(params.get("phone") || "");
    setSinNumberFilter(params.get("sinNumber") || "");
    setSinExpiryFilter(params.get("sinExpiry") || "");
    setWorkPermitUciFilter(params.get("workPermitUci") || "");
    setWorkPermitExpiryFilter(params.get("workPermitExpiry") || "");
    setSinExpiryStatusFilter(params.get("sinExpiryStatus") || "all");
    setWorkPermitExpiryStatusFilter(
      params.get("workPermitExpiryStatus") || "all"
    );
    setSearchTerm(params.get("search") || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  // Check for success message in navigation state
  useEffect(() => {
    if (location.state?.message) {
      setMessage(location.state.message);
      window.history.replaceState({}, document.title);
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  // Fetch profiles function with SIN/Work Permit filters
  const fetchProfiles = useCallback(async () => {
    try {
      console.log("Fetching jobseeker profiles for SIN/Work Permit view...");
      setLoading(true);

      const data = await getJobseekerProfiles({
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        nameFilter,
        emailFilter,
        phoneFilter,
        sinNumberFilter,
        sinExpiryFilter,
        workPermitUciFilter,
        workPermitExpiryFilter,
        sinExpiryStatusFilter,
        workPermitExpiryStatusFilter,
      });

      setProfiles(data.profiles);
      setPagination(data.pagination);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "An error occurred while fetching profiles";
      console.error("Error fetching profiles:", err);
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
    phoneFilter,
    sinNumberFilter,
    sinExpiryFilter,
    workPermitUciFilter,
    workPermitExpiryFilter,
    sinExpiryStatusFilter,
    workPermitExpiryStatusFilter,
  ]);

  useEffect(() => {
    // Check if user has access
    if (!isAdmin && !isRecruiter) {
      navigate("/dashboard");
      return;
    }

    fetchProfiles();
  }, [isAdmin, isRecruiter, navigate, fetchProfiles]);

  // Reset to first page when filters change
  useEffect(() => {
    if (pagination.page !== 1) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    searchTerm,
    nameFilter,
    emailFilter,
    phoneFilter,
    sinNumberFilter,
    sinExpiryFilter,
    workPermitUciFilter,
    workPermitExpiryFilter,
    sinExpiryStatusFilter,
    workPermitExpiryStatusFilter,
    pagination.page,
  ]);

  return { fetchProfiles };
}
