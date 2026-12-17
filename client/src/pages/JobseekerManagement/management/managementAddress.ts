/**
 * The list's filters as the address holds them (`/jobseeker-management?search=...&status=...`): a bookmark, the back button
 * and a link from another screen all open the list this way. Used for the filters' first values (so the first request
 * already carries them, inbox 177) and again when the address changes while the list is open.
 *
 *   /jobseeker-management?name=John&email=john@example.com&phone=1234567890&location=New%20York&employeeId=EMP001&experience=Senior&status=verified&date=2024-06-01&search=developer
 *
 * Any combination of these can be used; what is left out is empty ("all" for the choice filters).
 */
export function readAddressFilters(search: string) {
  const params = new URLSearchParams(search);
  return {
    nameFilter: params.get("name") || "",
    emailFilter: params.get("email") || "",
    phoneFilter: params.get("phone") || "",
    locationFilter: params.get("location") || "",
    employeeIdFilter: params.get("employeeId") || "",
    experienceFilter: params.get("experience") || "all",
    statusFilter: params.get("status") || "all",
    dateFilter: params.get("date") || "",
    searchTerm: params.get("search") || "",
  };
}
