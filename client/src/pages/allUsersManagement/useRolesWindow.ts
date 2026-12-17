import { AllAuthUserListItem } from "../../types/auth";
import { getUserRolesFromRaw } from "../../lib/auth";
import { setUserRolesAPI } from "../../services/api/user";
import { clearCacheFor } from "../../services/api";
import type { useUsersState } from "./useUsersState";
import type { useUsersRaw } from "./useUsersRaw";

export function useRolesWindow(
  ctx: ReturnType<typeof useUsersState> & ReturnType<typeof useUsersRaw>
) {
  const {
    canAssignRoles,
    pushStatus,
    rolesModalUser,
    selectedRoles,
    setIsRolesModalOpen,
    setRolesError,
    setRolesModalUser,
    setRolesSaving,
    setSelectedRoles,
    setUsers,
    t,
    updateRolesInRaw,
  } = ctx;
  const openRolesModal = (user: AllAuthUserListItem) => {
    if (!canAssignRoles) {
      pushStatus(t("userManagement.roleAssignmentUnauthorized"), 3000, "error");
      return;
    }
    // Only recruiter-type accounts should have editable roles.
    if (user.userType?.toLowerCase() !== "recruiter") {
      pushStatus(t("messages.error"), 3000, "error");
      return;
    }
    setRolesModalUser(user);
    setRolesError(null);
    const roles = getUserRolesFromRaw(user.raw);
    setSelectedRoles(roles);
    setIsRolesModalOpen(true);
  };

  const toggleRoleSelection = (role: string) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const saveRoles = async () => {
    if (!rolesModalUser) return;
    try {
      setRolesSaving(true);
      setRolesError(null);
      await setUserRolesAPI(rolesModalUser.id, selectedRoles);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === rolesModalUser.id
            ? {
                ...u,
                roles: [...selectedRoles],
                raw: updateRolesInRaw(
                  u.raw as Record<string, unknown>,
                  selectedRoles
                ),
              }
            : u
        )
      );
      clearCacheFor("/api/users");
      setIsRolesModalOpen(false);
      pushStatus(t("messages.updated"), 3000, "success");
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("messages.error");
      setRolesError(msg);
      pushStatus(msg, 6000, "error");
    } finally {
      setRolesSaving(false);
    }
  };

  return { openRolesModal, toggleRoleSelection, saveRoles };
}
