import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import { ExtendedJobSeekerProfile, PaginationInfo } from "./managementTypes";
import { useAuth } from "../../../contexts/AuthContext";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import { DELETE_JOBSEEKER_ROLES } from "../../../constants/accessControl";
import { useNavigate, useLocation } from "react-router-dom";
import { readAddressFilters } from "./managementAddress";

export function useManagementState() {
  const { t, language } = useLanguage();
  const location = useLocation();
  // The filters start from the address (a bookmark, or the back button), so the first request already carries them; the
  // effect that follows the address afterwards finds the same values and changes nothing (inbox 177).
  const fromAddress = readAddressFilters(location.search);
  const [profiles, setProfiles] = useState<ExtendedJobSeekerProfile[]>([]);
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
  const [nameFilter, setNameFilter] = useState(fromAddress.nameFilter);
  const [emailFilter, setEmailFilter] = useState(fromAddress.emailFilter);
  const [phoneFilter, setPhoneFilter] = useState(fromAddress.phoneFilter);
  const [locationFilter, setLocationFilter] = useState(
    fromAddress.locationFilter
  );
  const [employeeIdFilter, setEmployeeIdFilter] = useState(
    fromAddress.employeeIdFilter
  );
  const [experienceFilter, setExperienceFilter] = useState(
    fromAddress.experienceFilter
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    fromAddress.statusFilter
  );
  const [dateFilter, setDateFilter] = useState<string>(fromAddress.dateFilter);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [profileToDelete, setProfileToDelete] =
    useState<ExtendedJobSeekerProfile | null>(null);
  const [profileToEdit, setProfileToEdit] =
    useState<ExtendedJobSeekerProfile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { user, isAdmin, isRecruiter } = useAuth();
  const canDeleteProfiles = hasAnyExactAccessRole(user, DELETE_JOBSEEKER_ROLES);
  const navigate = useNavigate();

  return {
    t,
    language,
    profiles,
    setProfiles,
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
    nameFilter,
    setNameFilter,
    emailFilter,
    setEmailFilter,
    phoneFilter,
    setPhoneFilter,
    locationFilter,
    setLocationFilter,
    employeeIdFilter,
    setEmployeeIdFilter,
    experienceFilter,
    setExperienceFilter,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    isEditModalOpen,
    setIsEditModalOpen,
    profileToDelete,
    setProfileToDelete,
    profileToEdit,
    setProfileToEdit,
    isDeleting,
    setIsDeleting,
    deleteError,
    setDeleteError,
    user,
    isAdmin,
    isRecruiter,
    canDeleteProfiles,
    navigate,
    location,
  };
}
