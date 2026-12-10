import { useLanguage } from "../../../contexts/language/language-provider";
import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  ExtendedPositionData,
  PaginationInfo,
} from "./positionManagementTypes";
import { useAuth } from "../../../contexts/AuthContext";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import { DELETE_POSITION_ROLES } from "../../../constants/accessControl";

export function usePositionManagementState() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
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
  const [searchTerm, setSearchTerm] = useState("");
  const [positionIdFilter, setPositionIdFilter] = useState("");
  const [positionNumberFilter, setPositionNumberFilter] = useState("");
  const [titleFilter, setTitleFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [employmentTermFilter, setEmploymentTermFilter] = useState("all");
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState("all");
  const [positionCategoryFilter, setPositionCategoryFilter] = useState("all");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [showOnPortalFilter, setShowOnPortalFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [positionToDelete, setPositionToDelete] = useState<string | null>(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [positionToEdit, setPositionToEdit] = useState<string | null>(null);
  const [showEditConfirmation, setShowEditConfirmation] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { user } = useAuth();
  const canDeletePositions = hasAnyExactAccessRole(user, DELETE_POSITION_ROLES);

  return {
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
