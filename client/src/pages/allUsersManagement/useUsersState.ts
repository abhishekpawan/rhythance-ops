import { useLanguage } from "../../contexts/language/language-provider";
import { useLocation } from "react-router-dom";
import { USER_ROLES } from "../../constants/formOptions";
import { useState } from "react";
import { AllAuthUserListItem } from "../../types/auth";
import { PaginationInfo } from "./allUsersHelpers";
import { useAuth } from "../../contexts/AuthContext";
import { hasAccessRole } from "../../lib/auth";
import { DropdownOption } from "../../components/CustomDropdown";

export function useUsersState() {
  const { t } = useLanguage();
  const location = useLocation();
  const roleFilterOptions = [
    "jobseeker",
    "admin",
    ...USER_ROLES.filter((role) => role !== "admin"),
  ];
  const [users, setUsers] = useState<AllAuthUserListItem[]>([]);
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
  const [searchTerm, setSearchTerm] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [mobileFilter, setMobileFilter] = useState("");
  const [emailVerifiedFilter, setEmailVerifiedFilter] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [managerIdFilter, setManagerIdFilter] = useState("");
  const { user, isAdmin, isRecruiter } = useAuth();
  const canAssignRoles = isAdmin || hasAccessRole(user, "recruiter_director");

  // Manager modal state
  const [isManagerModalOpen, setIsManagerModalOpen] = useState(false);
  const [managerModalUser, setManagerModalUser] =
    useState<AllAuthUserListItem | null>(null);
  const [managerOptions, setManagerOptions] = useState<DropdownOption[]>([]);
  const [selectedManagerOption, setSelectedManagerOption] =
    useState<DropdownOption | null>(null);
  const [savingManager, setSavingManager] = useState(false);
  const [managerError, setManagerError] = useState<string | null>(null);
  const [managerLoading, setManagerLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<"success" | "error" | "pending">(
    "success"
  );

  // Roles modal state
  const [isRolesModalOpen, setIsRolesModalOpen] = useState(false);
  const [rolesModalUser, setRolesModalUser] =
    useState<AllAuthUserListItem | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [rolesSaving, setRolesSaving] = useState(false);
  const [rolesError, setRolesError] = useState<string | null>(null);

  // Resend invitation state
  const [resendingInvitation, setResendingInvitation] = useState<string | null>(
    null
  );

  const pushStatus = (
    msg: string,
    ttlMs = 3000,
    type: "success" | "error" | "pending" = "success"
  ) => {
    setStatusType(type);
    setStatusMessage(msg);
    if (ttlMs > 0) {
      setTimeout(
        () => setStatusMessage((curr) => (curr === msg ? null : curr)),
        ttlMs
      );
    }
  };

  return {
    t,
    location,
    roleFilterOptions,
    users,
    setUsers,
    pagination,
    setPagination,
    loading,
    setLoading,
    error,
    setError,
    searchTerm,
    setSearchTerm,
    nameFilter,
    setNameFilter,
    emailFilter,
    setEmailFilter,
    mobileFilter,
    setMobileFilter,
    emailVerifiedFilter,
    setEmailVerifiedFilter,
    userRoleFilter,
    setUserRoleFilter,
    managerIdFilter,
    setManagerIdFilter,
    user,
    isAdmin,
    isRecruiter,
    canAssignRoles,
    isManagerModalOpen,
    setIsManagerModalOpen,
    managerModalUser,
    setManagerModalUser,
    managerOptions,
    setManagerOptions,
    selectedManagerOption,
    setSelectedManagerOption,
    savingManager,
    setSavingManager,
    managerError,
    setManagerError,
    managerLoading,
    setManagerLoading,
    statusMessage,
    setStatusMessage,
    statusType,
    setStatusType,
    isRolesModalOpen,
    setIsRolesModalOpen,
    rolesModalUser,
    setRolesModalUser,
    selectedRoles,
    setSelectedRoles,
    rolesSaving,
    setRolesSaving,
    rolesError,
    setRolesError,
    resendingInvitation,
    setResendingInvitation,
    pushStatus,
  };
}
