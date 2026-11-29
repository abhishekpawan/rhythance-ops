/**
 * Helper function to apply filters to a Supabase query
 */
export function applyClientFilters(
  query: any,
  filters: {
    searchTerm?: string;
    companyNameFilter?: string;
    shortCodeFilter?: string;
    listNameFilter?: string;
    contactFilter?: string;
    emailFilter?: string;
    mobileFilter?: string;
    paymentMethodFilter?: string;
    paymentCycleFilter?: string;
  }
) {
  const {
    searchTerm,
    companyNameFilter,
    shortCodeFilter,
    listNameFilter,
    contactFilter,
    emailFilter,
    mobileFilter,
    paymentMethodFilter,
    paymentCycleFilter,
  } = filters;

  // Global search across multiple fields
  if (searchTerm && searchTerm.trim().length > 0) {
    const searchTermTrimmed = searchTerm.trim();
    query = query.or(
      `company_name.ilike.%${searchTermTrimmed}%,contact_person_name1.ilike.%${searchTermTrimmed}%,email_address1.ilike.%${searchTermTrimmed}%,short_code.ilike.%${searchTermTrimmed}%,list_name.ilike.%${searchTermTrimmed}%`
    );
  }

  // Individual column filters
  if (companyNameFilter && companyNameFilter.trim().length > 0) {
    query = query.ilike("company_name", `%${companyNameFilter.trim()}%`);
  }

  if (shortCodeFilter && shortCodeFilter.trim().length > 0) {
    query = query.ilike("short_code", `%${shortCodeFilter.trim()}%`);
  }

  if (listNameFilter && listNameFilter.trim().length > 0) {
    query = query.ilike("list_name", `%${listNameFilter.trim()}%`);
  }

  if (contactFilter && contactFilter.trim().length > 0) {
    query = query.ilike("contact_person_name1", `%${contactFilter.trim()}%`);
  }

  if (emailFilter && emailFilter.trim().length > 0) {
    query = query.ilike("email_address1", `%${emailFilter.trim()}%`);
  }

  if (mobileFilter && mobileFilter.trim().length > 0) {
    query = query.ilike("mobile1", `%${mobileFilter.trim()}%`);
  }

  if (paymentMethodFilter && paymentMethodFilter.trim().length > 0) {
    query = query.ilike(
      "preferred_payment_method",
      `%${paymentMethodFilter.trim()}%`
    );
  }

  if (paymentCycleFilter && paymentCycleFilter.trim().length > 0) {
    query = query.ilike("pay_cycle", `%${paymentCycleFilter.trim()}%`);
  }

  return query;
}
