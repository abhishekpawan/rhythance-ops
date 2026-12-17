import { useEffect } from "react";
import { getAllAuthUsersAPI } from "../../services/api/user";
import { AllAuthUserListResponse, AllAuthUserListItem } from "../../types/auth";
import { DropdownOption } from "../../components/CustomDropdown";
import type { useUsersState } from "./useUsersState";

export function useUsersManagerOptions(ctx: ReturnType<typeof useUsersState>) {
  const { setManagerLoading, setManagerOptions } = ctx;
  // Prepare manager options (admins + recruiters) for filtering and assignment
  useEffect(() => {
    const loadManagers = async () => {
      try {
        setManagerLoading(true);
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
      } finally {
        setManagerLoading(false);
      }
    };
    loadManagers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {};
}
