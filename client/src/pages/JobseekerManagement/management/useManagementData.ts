import { useEffect, useCallback } from "react";
import { getJobseekerProfiles } from "../../../services/api/jobseeker";
import type { useManagementState } from "./useManagementState";

export function useManagementData(ctx: ReturnType<typeof useManagementState>) {
  const {
    dateFilter,
    emailFilter,
    employeeIdFilter,
    experienceFilter,
    isAdmin,
    isRecruiter,
    location,
    locationFilter,
    nameFilter,
    navigate,
    pagination,
    phoneFilter,
    searchTerm,
    setDateFilter,
    setEmailFilter,
    setEmployeeIdFilter,
    setError,
    setExperienceFilter,
    setLoading,
    setLocationFilter,
    setMessage,
    setNameFilter,
    setPagination,
    setPhoneFilter,
    setProfiles,
    setSearchTerm,
    setStatusFilter,
    statusFilter,
  } = ctx;
  // --- New: Initialize filters from query params on mount ---
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setNameFilter(params.get("name") || "");
    setEmailFilter(params.get("email") || "");
    setPhoneFilter(params.get("phone") || "");
    setLocationFilter(params.get("location") || "");
    setEmployeeIdFilter(params.get("employeeId") || "");
    setExperienceFilter(params.get("experience") || "all");
    setStatusFilter(params.get("status") || "all");
    setDateFilter(params.get("date") || "");
    setSearchTerm(params.get("search") || "");
    // Optionally: setPagination if you want to support page/limit in URL

    // Example: How to use filter params in the URL
    //
    //   /jobseeker-management?name=John&email=john@example.com&phone=1234567890&location=New%20York&employeeId=EMP001&experience=Senior&status=verified&date=2024-06-01&search=developer
    //
    // Any combination of these params can be used to pre-populate filters on page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);
  // --- End new code ---

  // Check for success message in navigation state (e.g., from edit page)
  useEffect(() => {
    if (location.state?.message) {
      setMessage(location.state.message);

      // Clear the message from location state to prevent showing it again on refresh
      window.history.replaceState({}, document.title);

      // Auto-dismiss the success message after 5 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  // Simplified fetch function - all filtering is now server-side
  const fetchProfiles = useCallback(async () => {
    try {
      console.log("Fetching jobseeker profiles...");
      setLoading(true);

      const data = await getJobseekerProfiles({
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        nameFilter,
        emailFilter,
        phoneFilter,
        locationFilter,
        employeeIdFilter,
        experienceFilter,
        statusFilter,
        dateFilter,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pagination.page,
    pagination.limit,
    searchTerm,
    nameFilter,
    emailFilter,
    phoneFilter,
    locationFilter,
    employeeIdFilter,
    experienceFilter,
    statusFilter,
    dateFilter,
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
  }, [
    searchTerm,
    nameFilter,
    emailFilter,
    phoneFilter,
    locationFilter,
    employeeIdFilter,
    experienceFilter,
    statusFilter,
    dateFilter,
  ]);

  return { fetchProfiles };
}
