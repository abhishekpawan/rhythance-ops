import { useMemo } from "react";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import {
  POSITION_MATCHING_ROLES,
  REMOVE_ASSIGNED_JOBSEEKER_ROLES,
} from "../../../constants/accessControl";
import { DropdownOption } from "../../../components/CustomDropdown";
import {
  getPositionDisplayTitle,
  positionMatchingStyleDropdownSublabel,
} from "../../../utils/positionDisplay";
import type { usePositionMatchingState } from "./usePositionMatchingState";

export function usePositionMatchingOptions(
  ctx: ReturnType<typeof usePositionMatchingState>
) {
  const {
    assignedJobseekers,
    availabilityFilter,
    clients,
    experienceFilter,
    positions,
    selectedClient,
    selectedPosition,
    t,
    user,
  } = ctx;
  // Memoized values
  const isAuthorized = useMemo(
    () => hasAnyExactAccessRole(user, POSITION_MATCHING_ROLES),
    [user]
  );
  const canRemoveAssignedJobseekers = useMemo(
    () => hasAnyExactAccessRole(user, REMOVE_ASSIGNED_JOBSEEKER_ROLES),
    [user]
  );

  const clientOptions = useMemo(
    (): DropdownOption[] =>
      clients.map((client) => ({
        id: client.id || "",
        value: client.id || "",
        label: client.companyName || t("positionMatching.unknownClient"),
        sublabel: client.shortCode || "",
        isInactive: client.isInactive,
      })),
    [clients, t]
  );

  const selectedClientOption = useMemo(
    () =>
      selectedClient
        ? clientOptions.find((opt) => opt.id === selectedClient.id)
        : null,
    [selectedClient, clientOptions]
  );

  const positionOptions = useMemo(
    (): DropdownOption[] =>
      positions.map((position) => ({
        id: position.id || "",
        value: position.id || "",
        label: `${getPositionDisplayTitle(position, t("positionMatching.notSpecified"), t("positionManagement.positionTypeBadgeSubcategory"))} - ${position.positionNumber || t("positionMatching.notSpecified")}`,
        sublabel: positionMatchingStyleDropdownSublabel(position, t),
      })),
    [positions, t]
  );

  // Experience filter options
  const experienceOptions = useMemo(
    (): DropdownOption[] => [
      {
        id: "all",
        value: "all",
        label: t("positionMatching.filters.allExperience"),
      },
      {
        id: "0-6 Months",
        value: "0-6 Months",
        label: t("positionMatching.filters.experience06Months"),
      },
      {
        id: "6-12 Months",
        value: "6-12 Months",
        label: t("positionMatching.filters.experience612Months"),
      },
      {
        id: "1-2 Years",
        value: "1-2 Years",
        label: t("positionMatching.filters.experience12Years"),
      },
      {
        id: "2-3 Years",
        value: "2-3 Years",
        label: t("positionMatching.filters.experience23Years"),
      },
      {
        id: "3-4 Years",
        value: "3-4 Years",
        label: t("positionMatching.filters.experience34Years"),
      },
      {
        id: "4-5 Years",
        value: "4-5 Years",
        label: t("positionMatching.filters.experience45Years"),
      },
      {
        id: "5+ Years",
        value: "5+ Years",
        label: t("positionMatching.filters.experience5Plus"),
      },
    ],
    [t]
  );

  const selectedExperienceOption = useMemo(
    () =>
      experienceOptions.find((opt) => opt.id === experienceFilter) ||
      experienceOptions[0],
    [experienceFilter, experienceOptions]
  );

  // Availability filter options
  const availabilityOptions = useMemo(
    (): DropdownOption[] => [
      {
        id: "all",
        value: "all",
        label: t("positionMatching.filters.allAvailability"),
      },
      {
        id: "Full-Time",
        value: "Full-Time",
        label: t("positionMatching.filters.fullTime"),
      },
      {
        id: "Part-Time",
        value: "Part-Time",
        label: t("positionMatching.filters.partTime"),
      },
    ],
    [t]
  );

  const selectedAvailabilityOption = useMemo(
    () =>
      availabilityOptions.find((opt) => opt.id === availabilityFilter) ||
      availabilityOptions[0],
    [availabilityFilter, availabilityOptions]
  );

  const vacantSlotsCount = useMemo(() => {
    if (!selectedPosition) return 0;
    return Math.max(
      0,
      (selectedPosition.numberOfPositions || 0) - assignedJobseekers.length
    );
  }, [selectedPosition, assignedJobseekers.length]);

  const vacantSlots = useMemo(
    () => Array(vacantSlotsCount).fill(null),
    [vacantSlotsCount]
  );

  return {
    isAuthorized,
    canRemoveAssignedJobseekers,
    clientOptions,
    selectedClientOption,
    positionOptions,
    experienceOptions,
    selectedExperienceOption,
    availabilityOptions,
    selectedAvailabilityOption,
    vacantSlotsCount,
    vacantSlots,
  };
}
