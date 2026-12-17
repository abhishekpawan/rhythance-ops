import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import { ExtendedJobSeekerProfile, PaginationInfo } from "./managementTypes";
import { useAuth } from "../../../contexts/AuthContext";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import { DELETE_JOBSEEKER_ROLES } from "../../../constants/accessControl";
import { useNavigate, useLocation } from "react-router-dom";

export function useManagementState() {
  const { t } = useLanguage();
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
  const [searchTerm, setSearchTerm] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [phoneFilter, setPhoneFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [employeeIdFilter, setEmployeeIdFilter] = useState("");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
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
  const location = useLocation();

  return {
    t,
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
