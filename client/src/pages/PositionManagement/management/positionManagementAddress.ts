/**
 * The list's filters as the address holds them (`/position-management?search=...&positionId=...`): a bookmark, the
 * back button and a link from another screen all open the list this way. Used for the filters' first values (so the first
 * request already carries them, inbox 133) and again when the address changes while the list is open.
 *
 *   /position-management?search=Developer&positionId=POS123&positionNumber=P001&title=Frontend&client=Acme%20Corp&location=Toronto&employmentTerm=Full-Time&employmentType=Permanent&positionCategory=IT&experience=Senior&showOnPortal=true&date=2024-07-01
 *
 * Any combination of these can be used; what is left out is empty ("all" for the choice filters).
 */
export function readAddressFilters(search: string) {
  const params = new URLSearchParams(search);
  return {
    searchTerm: params.get("search") || "",
    positionIdFilter: params.get("positionId") || "",
    positionNumberFilter: params.get("positionNumber") || "",
    titleFilter: params.get("title") || "",
    clientFilter: params.get("client") || "",
    locationFilter: params.get("location") || "",
    employmentTermFilter: params.get("employmentTerm") || "all",
    employmentTypeFilter: params.get("employmentType") || "all",
    positionCategoryFilter: params.get("positionCategory") || "all",
    experienceFilter: params.get("experience") || "all",
    showOnPortalFilter: params.get("showOnPortal") || "all",
    dateFilter: params.get("date") || "",
  };
}
