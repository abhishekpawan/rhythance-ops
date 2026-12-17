import { getTodayInCanada, addDaysToDateStr } from "../utils/dateUtils.js";

// The list filters of the jobseeker list and of the drafts list (moved out of routes/jobseekers.ts unchanged, R-9s; the
// drafts' filter was a function inside its handler and now takes its four values as an argument).

/**
 * Helper function to apply filters to a Supabase query
 */
export function applyFilters(
  query: any,
  filters: {
    search?: string;
    nameFilter?: string;
    emailFilter?: string;
    phoneFilter?: string;
    locationFilter?: string;
    experienceFilter?: string;
    statusFilter?: string;
    employeeIdFilter?: string;
    creatorFilter?: string;
    updaterFilter?: string;
    dateFilter?: string;
    createdDateFilter?: string;
    sinNumberFilter?: string;
    sinExpiryFilter?: string;
    workPermitUciFilter?: string;
    workPermitExpiryFilter?: string;
    sinExpiryStatusFilter?: string;
    workPermitExpiryStatusFilter?: string;
  }
) {
  const {
    search,
    nameFilter,
    emailFilter,
    phoneFilter,
    locationFilter,
    experienceFilter,
    statusFilter,
    employeeIdFilter,
    creatorFilter,
    updaterFilter,
    dateFilter,
    createdDateFilter,
    sinNumberFilter,
    sinExpiryFilter,
    workPermitUciFilter,
    workPermitExpiryFilter,
    sinExpiryStatusFilter,
    workPermitExpiryStatusFilter,
  } = filters;

  // Global search across multiple fields
  if (search && search.trim().length > 0) {
    const searchTerm = search.trim();
    query = query.or(
      `verification_status.ilike.%${searchTerm}%,first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,mobile.ilike.%${searchTerm}%,experience.ilike.%${searchTerm}%,employee_id.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,province.ilike.%${searchTerm}%`
    );
  }

  // Individual column filters
  if (nameFilter && nameFilter.trim().length > 0) {
    const nameTerm = nameFilter.trim();
    query = query.or(
      `first_name.ilike.%${nameTerm}%,last_name.ilike.%${nameTerm}%`
    );
  }

  if (emailFilter && emailFilter.trim().length > 0) {
    query = query.ilike("email", `%${emailFilter.trim()}%`);
  }

  if (phoneFilter && phoneFilter.trim().length > 0) {
    query = query.ilike("mobile", `%${phoneFilter.trim()}%`);
  }

  if (locationFilter && locationFilter.trim().length > 0) {
    const locationTerm = locationFilter.trim();
    query = query.or(
      `city.ilike.%${locationTerm}%,province.ilike.%${locationTerm}%`
    );
  }

  if (
    experienceFilter &&
    experienceFilter !== "all" &&
    experienceFilter.trim().length > 0
  ) {
    query = query.ilike("experience", `%${experienceFilter.trim()}%`);
  }

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("verification_status", statusFilter);
  }

  if (employeeIdFilter && employeeIdFilter.trim().length > 0) {
    query = query.ilike("employee_id", `%${employeeIdFilter.trim()}%`);
  }

  // Date filters
  if (dateFilter) {
    const filterDate = new Date(dateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("updated_at", filterDate.toISOString())
      .lt("updated_at", nextDay.toISOString());
  }

  if (createdDateFilter) {
    const filterDate = new Date(createdDateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("created_at", filterDate.toISOString())
      .lt("created_at", nextDay.toISOString());
  }

  // SIN Number filter
  if (sinNumberFilter && sinNumberFilter.trim().length > 0) {
    query = query.ilike("sin_number", `%${sinNumberFilter.trim()}%`);
  }

  // SIN Expiry filter
  if (sinExpiryFilter && sinExpiryFilter.trim().length > 0) {
    query = query.eq("sin_expiry", sinExpiryFilter.trim());
  }

  // Work Permit UCI filter
  if (workPermitUciFilter && workPermitUciFilter.trim().length > 0) {
    query = query.ilike("work_permit_uci", `%${workPermitUciFilter.trim()}%`);
  }

  // Work Permit Expiry filter
  if (workPermitExpiryFilter && workPermitExpiryFilter.trim().length > 0) {
    query = query.eq("work_permit_expiry", workPermitExpiryFilter.trim());
  }

  // SIN Expiry Status filter
  if (sinExpiryStatusFilter && sinExpiryStatusFilter !== "all") {
    const todayStr = getTodayInCanada();

    switch (sinExpiryStatusFilter) {
      case "expired":
        query = query.lt("sin_expiry", todayStr);
        break;
      case "expiring-30":
        query = query
          .gte("sin_expiry", todayStr)
          .lte("sin_expiry", addDaysToDateStr(todayStr, 30));
        break;
      case "expiring-60":
        query = query
          .gte("sin_expiry", todayStr)
          .lte("sin_expiry", addDaysToDateStr(todayStr, 60));
        break;
      case "expiring-90":
        query = query
          .gte("sin_expiry", todayStr)
          .lte("sin_expiry", addDaysToDateStr(todayStr, 90));
        break;
      case "expiring-after-90":
        query = query.gt("sin_expiry", addDaysToDateStr(todayStr, 90));
        break;
    }
  }

  // Work Permit Expiry Status filter
  if (workPermitExpiryStatusFilter && workPermitExpiryStatusFilter !== "all") {
    const todayStr = getTodayInCanada();

    switch (workPermitExpiryStatusFilter) {
      case "expired":
        query = query.lt("work_permit_expiry", todayStr);
        break;
      case "expiring-30":
        query = query
          .gte("work_permit_expiry", todayStr)
          .lte("work_permit_expiry", addDaysToDateStr(todayStr, 30));
        break;
      case "expiring-60":
        query = query
          .gte("work_permit_expiry", todayStr)
          .lte("work_permit_expiry", addDaysToDateStr(todayStr, 60));
        break;
      case "expiring-90":
        query = query
          .gte("work_permit_expiry", todayStr)
          .lte("work_permit_expiry", addDaysToDateStr(todayStr, 90));
        break;
      case "expiring-after-90":
        query = query.gt("work_permit_expiry", addDaysToDateStr(todayStr, 90));
        break;
    }
  }

  // Note: creatorFilter and updaterFilter would require JOINs with auth.users
  // For now, we'll skip these as they require more complex queries
  // TODO: Implement these filters with proper JOINs or stored procedures

  return query;
}

/**
 * Helper function to apply filters to a drafts query
 */
export function applyDraftFilters(
  query: any,
  filters: {
    search: string;
    emailFilter: string;
    dateFilter: string;
    createdDateFilter: string;
  }
) {
  const { search, emailFilter, dateFilter, createdDateFilter } = filters;

  // Global search across multiple fields
  if (search) {
    const searchTerm = search.trim();
    query = query.or(`email.ilike.%${searchTerm}%`);
  }

  // Specific field filters
  if (emailFilter) {
    query = query.ilike("email", `%${emailFilter}%`);
  }

  // Date filters
  if (dateFilter) {
    const filterDate = new Date(dateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("updated_at", filterDate.toISOString())
      .lt("updated_at", nextDay.toISOString());
  }

  if (createdDateFilter) {
    const filterDate = new Date(createdDateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("created_at", filterDate.toISOString())
      .lt("created_at", nextDay.toISOString());
  }

  return query;
}

/**
 * True when the person's name or e-mail holds the text (any capitals): the drafts list's creator and updater boxes. The
 * person is a sign-in account as `loadDraftUsers` reads it (null when it could not be read).
 */
export function userMatches(
  user: { name?: string; email?: string } | null | undefined,
  text: string
) {
  if (!user) return false;
  const searchTerm = text.toLowerCase();
  return (
    (!!user.name && user.name.toLowerCase().includes(searchTerm)) ||
    (!!user.email && user.email.toLowerCase().includes(searchTerm))
  );
}
