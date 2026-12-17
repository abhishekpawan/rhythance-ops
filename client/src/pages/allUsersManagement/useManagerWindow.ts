import { AllAuthUserListItem, AllAuthUserListResponse } from "../../types/auth";
import { getAllAuthUsersAPI, setUserManagerAPI } from "../../services/api/user";
import { DropdownOption } from "../../components/CustomDropdown";
import { clearCacheFor } from "../../services/api";
import type { useUsersState } from "./useUsersState";
import type { useUsersRaw } from "./useUsersRaw";

export function useManagerWindow(
  ctx: ReturnType<typeof useUsersState> & ReturnType<typeof useUsersRaw>
) {
  const {
    getUsersManagerFromRaw,
    managerModalUser,
    pushStatus,
    selectedManagerOption,
    setIsManagerModalOpen,
    setManagerError,
    setManagerLoading,
    setManagerModalUser,
    setManagerOptions,
    setSavingManager,
    setSelectedManagerOption,
    setUsers,
    t,
    updateManagerInRaw,
  } = ctx;
  const openManagerModal = async (user: AllAuthUserListItem) => {
    setManagerModalUser(user);
    try {
      setManagerError(null);
      setManagerLoading(true);
      // Fetch admins and recruiters explicitly, then merge
      const [adminsResp, recruitersResp] = await Promise.all([
        getAllAuthUsersAPI({
          userTypeFilter: "admin",
          page: 1,
          limit: 5000,
        }) as Promise<AllAuthUserListResponse>,
        getAllAuthUsersAPI({
          userTypeFilter: "recruiter",
          page: 1,
          limit: 5000,
        }) as Promise<AllAuthUserListResponse>,
      ]);
      const merged = [
        ...(adminsResp?.users || []),
        ...(recruitersResp?.users || []),
      ];
      const dedupMap = new Map<string, AllAuthUserListItem>();
      for (const u of merged) dedupMap.set(u.id, u);
      const allowed = Array.from(dedupMap.values());
      const opts: DropdownOption[] = allowed.map((u) => ({
        id: u.id,
        label: u.name || u.email,
        sublabel: u.email,
        value: u.id,
      }));
      setManagerOptions(opts);
      if (opts.length === 0) {
        pushStatus(t("userManagement.errorFetchingUsers"), 3000, "error");
      }
      const currentManagerId = getUsersManagerFromRaw(
        user.raw as Record<string, unknown>
      );
      const currentOpt = opts.find((o) => o.id === currentManagerId) || null;
      setSelectedManagerOption(currentOpt);
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("messages.error");
      setManagerError(msg);
      pushStatus(msg, 6000, "error");
    } finally {
      setManagerLoading(false);
    }
    setIsManagerModalOpen(true);
  };

  const saveManager = async () => {
    if (!managerModalUser) return;
    try {
      setSavingManager(true);
      setManagerError(null);
      const managerId = selectedManagerOption
        ? String(selectedManagerOption.value)
        : null;
      await setUserManagerAPI(managerModalUser.id, managerId);
      // Optimistically update local state so UI reflects immediately
      setUsers((prev) =>
        prev.map((u) =>
          u.id === managerModalUser.id
            ? {
                ...u,
                raw: updateManagerInRaw(
                  u.raw as Record<string, unknown>,
                  managerId
                ),
              }
            : u
        )
      );
      // Invalidate cached lists so future visits see fresh data
      clearCacheFor("/api/users");
      setIsManagerModalOpen(false);
      pushStatus(t("messages.updated"), 3000, "success");
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("messages.error");
      setManagerError(msg);
      pushStatus(msg, 6000, "error");
    } finally {
      setSavingManager(false);
    }
  };

  return { openManagerModal, saveManager };
}
