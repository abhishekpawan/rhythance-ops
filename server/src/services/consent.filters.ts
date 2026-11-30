// The filters of the consent documents list and of the consent records list (moved out of routes/consent.ts unchanged).

/**
 * Helper function to apply filters to a Supabase query for consent documents
 */
export function applyConsentDocumentFilters(
  query: any,
  filters: {
    search?: string;
    fileNameFilter?: string;
    uploaderFilter?: string;
    statusFilter?: string;
    recipientTypeFilter?: string;
    dateFilter?: string;
  }
) {
  const { search, fileNameFilter, statusFilter, dateFilter } = filters;

  // Global search across multiple fields
  if (search && search.trim().length > 0) {
    const searchTerm = search.trim();
    query = query.or(
      `file_name.ilike.%${searchTerm}%,file_path.ilike.%${searchTerm}%`
    );
  }

  // Individual column filters
  if (fileNameFilter && fileNameFilter.trim().length > 0) {
    query = query.ilike("file_name", `%${fileNameFilter.trim()}%`);
  }

  if (statusFilter && statusFilter.trim().length > 0) {
    const status = statusFilter.trim().toLowerCase() === "active";
    query = query.eq("is_active", status);
  }

  // Note: recipientTypeFilter will be handled in the main query with join

  // Date filters
  if (dateFilter) {
    const filterDate = new Date(dateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("created_at", filterDate.toISOString())
      .lt("created_at", nextDay.toISOString());
  }

  return query;
}

/**
 * Helper function to apply filters to consent records query
 */
export function applyConsentRecordFilters(
  query: any,
  filters: {
    search?: string;
    statusFilter?: string;
    typeFilter?: string;
    nameFilter?: string;
    dateFilter?: string;
  }
) {
  const { search, statusFilter, typeFilter, nameFilter, dateFilter } = filters;

  // Global search
  if (search && search.trim().length > 0) {
    const searchTerm = search.trim();
    query = query.or(`consented_name.ilike.%${searchTerm}%`);
  }

  // Status filter
  if (statusFilter && statusFilter.trim().length > 0) {
    query = query.eq("status", statusFilter.trim());
  }

  // Type filter
  if (typeFilter && typeFilter.trim().length > 0) {
    query = query.eq("consentable_type", typeFilter.trim());
  }

  // Name filter
  if (nameFilter && nameFilter.trim().length > 0) {
    query = query.ilike("consented_name", `%${nameFilter.trim()}%`);
  }

  // Date filter
  if (dateFilter) {
    const filterDate = new Date(dateFilter);
    const nextDay = new Date(filterDate);
    nextDay.setDate(nextDay.getDate() + 1);
    query = query
      .gte("sent_at", filterDate.toISOString())
      .lt("sent_at", nextDay.toISOString());
  }

  return query;
}
