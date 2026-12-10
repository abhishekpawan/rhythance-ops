import { useEffect } from "react";
import { loadingMessageKeys } from "./loadingMessageKeys";
import type { usePositionMatchingState } from "./usePositionMatchingState";
import type { usePositionMatchingOptions } from "./usePositionMatchingOptions";
import type { usePositionMatchingFetch } from "./usePositionMatchingFetch";
import type { usePositionMatchingHandlers } from "./usePositionMatchingHandlers";

export function usePositionMatchingEffects(
  ctx: ReturnType<typeof usePositionMatchingState> &
    ReturnType<typeof usePositionMatchingOptions> &
    ReturnType<typeof usePositionMatchingFetch> &
    ReturnType<typeof usePositionMatchingHandlers>
) {
  const {
    availabilityFilter,
    candidatesLoading,
    clients,
    experienceFilter,
    fetchCandidates,
    fetchClientPositions,
    fetchClients,
    handlePositionSelect,
    isAuthorized,
    loadingMessageIndex,
    navigate,
    onlyAvailable,
    pagination,
    positions,
    searchParams,
    searchTerm,
    selectedClient,
    selectedPosition,
    setAssignedJobseekers,
    setCandidates,
    setLoadingMessageIndex,
    setPagination,
    setPositions,
    setPositionsLoading,
    setSelectedClient,
    setSelectedPosition,
    weekendAvailabilityOnly,
  } = ctx;
  // Loading message animation effect
  useEffect(() => {
    if (!candidatesLoading) {
      setLoadingMessageIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setLoadingMessageIndex(
        (prevIndex) => (prevIndex + 1) % loadingMessageKeys.length
      );
    }, loadingMessageKeys[loadingMessageIndex]?.duration || 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesLoading, loadingMessageIndex]);

  // Initialize component - fetch clients
  useEffect(() => {
    if (!isAuthorized) {
      navigate("/dashboard");
      return;
    }
    fetchClients();
  }, [isAuthorized, navigate, fetchClients]);

  // Fetch positions when client is selected
  useEffect(() => {
    if (selectedClient?.id) {
      setPositionsLoading(true);
      fetchClientPositions(selectedClient.id);
      setSelectedPosition(null);
      setPositions([]);
      setCandidates([]);
      setAssignedJobseekers([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClient?.id, fetchClientPositions]);

  // Auto-select client and position from URL parameters after clients are loaded
  useEffect(() => {
    const clientIdFromUrl = searchParams.get("clientId");
    const positionIdFromUrl = searchParams.get("positionId");

    // Auto-select client if specified in URL
    if (clientIdFromUrl && clients.length > 0 && !selectedClient) {
      const matchingClient = clients.find((c) => c.id === clientIdFromUrl);
      if (matchingClient) {
        setSelectedClient(matchingClient);
      }
    }

    // Auto-select position if specified in URL (only after positions are loaded)
    if (
      positionIdFromUrl &&
      positions.length > 0 &&
      !selectedPosition &&
      selectedClient
    ) {
      const matchingPosition = positions.find(
        (p) => p.id === positionIdFromUrl
      );
      if (matchingPosition) {
        handlePositionSelect(positionIdFromUrl);
      }
    }
  }, [clients, positions, selectedClient, selectedPosition, searchParams]);

  // Fetch candidates when position or filters change
  useEffect(() => {
    if (selectedPosition?.id) {
      fetchCandidates();
    }
  }, [selectedPosition?.id, fetchCandidates]);

  // Reset pagination when filters change
  useEffect(() => {
    if (pagination.page !== 1) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
  }, [
    searchTerm,
    experienceFilter,
    availabilityFilter,
    weekendAvailabilityOnly,
    onlyAvailable,
  ]);

  return {};
}
