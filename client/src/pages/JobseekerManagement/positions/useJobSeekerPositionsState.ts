import { useAuth } from "../../../contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import { CandidateAssignment } from "../../../services/api/position";
import { PositionStatus, PaginationInfo, FilterState } from "./positionsTypes";

export function useJobSeekerPositionsState() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t, language } = useLanguage();
  const [assignments, setAssignments] = useState<CandidateAssignment[]>([]);
  const [statusCounts, setStatusCounts] = useState({
    active: 0,
    completed: 0,
    upcoming: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PositionStatus>("all");

  const ITEMS_PER_PAGE = 10;

  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: ITEMS_PER_PAGE,
  });

  const [filters, setFilters] = useState<FilterState>({
    status: "all",
    search: "",
    employmentType: "all",
    positionCategory: "all",
  });

  // Get user's profile ID for fetching assignments
  const [profileId, setProfileId] = useState<string | null>(null);

  return {
    user,
    navigate,
    location,
    t,
    language,
    assignments,
    setAssignments,
    statusCounts,
    setStatusCounts,
    loading,
    setLoading,
    error,
    setError,
    activeTab,
    setActiveTab,
    ITEMS_PER_PAGE,
    pagination,
    setPagination,
    filters,
    setFilters,
    profileId,
    setProfileId,
  };
}
