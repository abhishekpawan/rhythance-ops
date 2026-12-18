import { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { hasAnyExactAccessRole, isSuperAdmin } from "../../lib/auth";
import { SUPPORT_SHARED_VIEW_ROLES } from "../../constants/accessControl";
import { getSupportViewer, SupportViewer } from "../../services/api/support";

/**
 * Whether the signed-in person is a support agent and may see everyone's tickets. The server decides
 * (superadmin role, or a staff account listed in the support team emails setting); until it answers, the
 * roles in the browser give the first guess, so a superadmin sees the agent view at once.
 */
export function useSupportViewer(): SupportViewer {
  const { user } = useAuth();
  const superAdmin = isSuperAdmin(user);
  const sharedRole = hasAnyExactAccessRole(user, SUPPORT_SHARED_VIEW_ROLES);
  const [viewer, setViewer] = useState<SupportViewer>({
    isAgent: superAdmin,
    canViewShared: superAdmin || sharedRole,
  });

  useEffect(() => {
    setViewer({ isAgent: superAdmin, canViewShared: superAdmin || sharedRole });
    if (!user?.id) return;
    let active = true;
    getSupportViewer()
      .then((answer) => {
        if (active) setViewer(answer);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user?.id, superAdmin, sharedRole]);

  return viewer;
}
