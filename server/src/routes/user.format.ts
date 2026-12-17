import { getResolvedUserRoles } from "../middleware/auth.js";

// The list and single-user answers of /api/users: the type of a row of list_auth_users, the type of a formatted row,
// the formatter of one row and the filters of the list (moved out of user.ts: the same statements).

export type ListAuthUser = {
  id: string;
  email: string;
  user_metadata: {
    name?: string;
    user_type?: string;
    phoneNumber?: string;
    [key: string]: any;
  } | null;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  [key: string]: any;
};

export type FormattedUser = {
  id: string;
  email: string;
  name: string;
  userType: string;
  phoneNumber: string;
  emailVerified: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  roles: string[];
  resolvedRoles: string[];
  raw: ListAuthUser;
};

export const formatAuthUser = (user: ListAuthUser) => {
  const meta = user.user_metadata || {};
  const rolesSource = meta?.user_role;
  const roles = Array.isArray(rolesSource)
    ? rolesSource.filter((r: unknown): r is string => typeof r === "string")
    : [];
  const resolvedRoles = getResolvedUserRoles({
    id: user.id,
    user_metadata: meta,
  } as any);
  return {
    id: user.id,
    email: user.email,
    name: meta.name || "",
    userType: meta.user_type || "",
    phoneNumber: meta.phoneNumber || "",
    emailVerified: !!user.email_confirmed_at,
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at,
    roles,
    resolvedRoles,
    raw: user, // full raw user JSON
  };
};

export interface UserListFilters {
  search: string;
  nameFilter: string;
  emailFilter: string;
  mobileFilter: string;
  userTypeFilter: string;
  emailVerifiedFilter: string;
  userRoleFilter: string;
  managerIdFilter: string;
}

export function applyUserFilters(
  formattedUsers: FormattedUser[],
  {
    search,
    nameFilter,
    emailFilter,
    mobileFilter,
    userTypeFilter,
    emailVerifiedFilter,
    userRoleFilter,
    managerIdFilter,
  }: UserListFilters
) {
  if (search && search.trim().length > 0) {
    const s = search.trim().toLowerCase();
    formattedUsers = formattedUsers.filter(
      (u: FormattedUser) =>
        u.email.toLowerCase().includes(s) ||
        u.name.toLowerCase().includes(s) ||
        u.phoneNumber.toLowerCase().includes(s) ||
        u.userType.toLowerCase().includes(s)
    );
  }
  if (nameFilter) {
    formattedUsers = formattedUsers.filter((u: FormattedUser) =>
      u.name.toLowerCase().includes(nameFilter.toLowerCase())
    );
  }
  if (emailFilter) {
    formattedUsers = formattedUsers.filter((u: FormattedUser) =>
      u.email.toLowerCase().includes(emailFilter.toLowerCase())
    );
  }
  if (mobileFilter) {
    formattedUsers = formattedUsers.filter((u: FormattedUser) =>
      u.phoneNumber.toLowerCase().includes(mobileFilter.toLowerCase())
    );
  }
  if (userTypeFilter) {
    formattedUsers = formattedUsers.filter(
      (u: FormattedUser) => u.userType === userTypeFilter
    );
  }
  if (emailVerifiedFilter) {
    if (emailVerifiedFilter === "true") {
      formattedUsers = formattedUsers.filter(
        (u: FormattedUser) => u.emailVerified
      );
    } else if (emailVerifiedFilter === "false") {
      formattedUsers = formattedUsers.filter(
        (u: FormattedUser) => !u.emailVerified
      );
    }
  }
  if (userRoleFilter) {
    formattedUsers = formattedUsers.filter((u: FormattedUser) =>
      u.resolvedRoles.some((role) => role === userRoleFilter)
    );
  }
  // Filter by manager id present in metadata.hierarchy.manager_id
  if (managerIdFilter) {
    const mid = String(managerIdFilter);
    formattedUsers = formattedUsers.filter((u: FormattedUser) => {
      const rawAny: any = u.raw as any;
      const mgr =
        rawAny?.user_metadata?.hierarchy?.manager_id ??
        rawAny?.raw_user_meta_data?.hierarchy?.manager_id;
      return typeof mgr === "string" && mgr === mid;
    });
  }
  return formattedUsers;
}
