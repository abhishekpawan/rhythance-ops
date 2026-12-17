export function useUsersRaw() {
  type RawHierarchy = { manager_id?: string };
  type RawMeta = { hierarchy?: RawHierarchy; onboarding_complete?: unknown };
  type RawContainer = { user_metadata?: RawMeta; raw_user_meta_data?: RawMeta };
  const getUsersManagerFromRaw = (
    raw: Record<string, unknown>
  ): string | null => {
    try {
      const container =
        (raw as unknown as RawContainer) || ({} as RawContainer);
      const meta = (container.user_metadata || container.raw_user_meta_data) as
        RawMeta | undefined;
      const mgr = meta?.hierarchy?.manager_id;
      return typeof mgr === "string" && mgr.length > 0 ? mgr : null;
    } catch {
      return null;
    }
  };

  // Read onboarding_complete flag from user raw metadata
  const getOnboardingCompleteFromRaw = (
    raw: Record<string, unknown>
  ): boolean | null => {
    try {
      const container =
        (raw as unknown as RawContainer) || ({} as RawContainer);
      const meta = (container.user_metadata || container.raw_user_meta_data) as
        RawMeta | undefined;
      const flag = meta?.onboarding_complete;
      return typeof flag === "boolean" ? flag : null;
    } catch {
      return null;
    }
  };

  const updateManagerInRaw = (
    raw: Record<string, unknown>,
    managerId: string | null
  ): Record<string, unknown> => {
    const container = (raw as unknown as RawContainer) || ({} as RawContainer);
    const meta: RawMeta = (container.user_metadata ||
      container.raw_user_meta_data ||
      {}) as RawMeta;
    const hierarchy: RawHierarchy = { ...(meta.hierarchy || {}) };
    hierarchy.manager_id = managerId || (null as unknown as string | undefined);
    const nextMeta: RawMeta = { ...meta, hierarchy };

    // Prefer updating user_metadata if present; else fall back to raw_user_meta_data
    if (container.user_metadata) {
      return { ...raw, user_metadata: nextMeta } as Record<string, unknown>;
    }
    if (container.raw_user_meta_data) {
      return { ...raw, raw_user_meta_data: nextMeta } as Record<
        string,
        unknown
      >;
    }
    // If neither existed, set user_metadata
    return { ...raw, user_metadata: nextMeta } as Record<string, unknown>;
  };

  const updateRolesInRaw = (
    raw: Record<string, unknown>,
    roles: string[]
  ): Record<string, unknown> => {
    const container = (raw as unknown as RawContainer) || ({} as RawContainer);
    const meta: RawMeta = (container.user_metadata ||
      container.raw_user_meta_data ||
      {}) as RawMeta & { user_role?: unknown };
    const nextMeta: RawMeta & { user_role?: string[] } = {
      ...meta,
      user_role: roles,
    };

    if (container.user_metadata) {
      return { ...raw, user_metadata: nextMeta } as Record<string, unknown>;
    }
    if (container.raw_user_meta_data) {
      return { ...raw, raw_user_meta_data: nextMeta } as Record<
        string,
        unknown
      >;
    }
    return { ...raw, user_metadata: nextMeta } as Record<string, unknown>;
  };

  return {
    getUsersManagerFromRaw,
    getOnboardingCompleteFromRaw,
    updateManagerInRaw,
    updateRolesInRaw,
  };
}
