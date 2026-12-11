import { useLanguage } from "../../../contexts/language/language-provider";
import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import type { ExtendedPositionData } from "../positionRowCase";
import type { PaginationInfo } from "../positionPaging";
import { useAuth } from "../../../contexts/AuthContext";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import { DELETE_POSITION_ROLES } from "../../../constants/accessControl";
import { readAddressFilters } from "./positionManagementAddress";

export function usePositionManagementState() {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  // The filters start from the address (a bookmark, or the back button), so the first request already carries them; the
  // effect that follows the address afterwards finds the same values and changes nothing (inbox 133).
  const fromAddress = readAddressFilters(location.search);
  const [positions, setPositions] = useState<ExtendedPositionData[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalFiltered: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(fromAddress.searchTerm);
  const [positionIdFilter, setPositionIdFilter] = useState(
    fromAddress.positionIdFilter
  );
  const [positionNumberFilter, setPositionNumberFilter] = useState(
    fromAddress.positionNumberFilter
  );
  const [titleFilter, setTitleFilter] = useState(fromAddress.titleFilter);
  const [clientFilter, setClientFilter] = useState(fromAddress.clientFilter);
  const [locationFilter, setLocationFilter] = useState(
    fromAddress.locationFilter
  );
  const [employmentTermFilter, setEmploymentTermFilter] = useState(
    fromAddress.employmentTermFilter
  );
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState(
    fromAddress.employmentTypeFilter
  );
  const [positionCategoryFilter, setPositionCategoryFilter] = useState(
    fromAddress.positionCategoryFilter
  );
  const [experienceFilter, setExperienceFilter] = useState(
    fromAddress.experienceFilter
  );
  const [showOnPortalFilter, setShowOnPortalFilter] = useState(
    fromAddress.showOnPortalFilter
  );
  const [dateFilter, setDateFilter] = useState(fromAddress.dateFilter);
  const [positionToDelete, setPositionToDelete] = useState<string | null>(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [positionToEdit, setPositionToEdit] = useState<string | null>(null);
  const [showEditConfirmation, setShowEditConfirmation] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { user } = useAuth();
  const canDeletePositions = hasAnyExactAccessRole(user, DELETE_POSITION_ROLES);

  return {
    language,
    t,
    navigate,
    location,
    positions,
    setPositions,
    pagination,
    setPagination,
    loading,
    setLoading,
    error,
    setError,
    message,
    setMessage,
    searchTerm,
    setSearchTerm,
    positionIdFilter,
    setPositionIdFilter,
    positionNumberFilter,
    setPositionNumberFilter,
    titleFilter,
    setTitleFilter,
    clientFilter,
    setClientFilter,
    locationFilter,
    setLocationFilter,
    employmentTermFilter,
    setEmploymentTermFilter,
    employmentTypeFilter,
    setEmploymentTypeFilter,
    positionCategoryFilter,
    setPositionCategoryFilter,
    experienceFilter,
    setExperienceFilter,
    showOnPortalFilter,
    setShowOnPortalFilter,
    dateFilter,
    setDateFilter,
    positionToDelete,
    setPositionToDelete,
    showDeleteConfirmation,
    setShowDeleteConfirmation,
    positionToEdit,
    setPositionToEdit,
    showEditConfirmation,
    setShowEditConfirmation,
    isDeleting,
    setIsDeleting,
    deleteError,
    setDeleteError,
    user,
    canDeletePositions,
  };
}
