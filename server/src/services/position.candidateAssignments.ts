// The pure parts of "the positions of one jobseeker" (GET /api/positions/candidate/:candidateId/assignments): the
// column list, the answer's shape for one assignment, the position-level filters and the order. No database, no network.
// Moved out of routes/positions.ts unchanged (R-8s); the controller does the access check and the queries.

// Columns of the assignments query, with the position's fields
export const CANDIDATE_ASSIGNMENTS_SELECT = `
          id,
          position_id,
          candidate_id,
          start_date,
          end_date,
          status,
          created_at,
          updated_at,
          positions:position_id (
            id,
            position_code,
            title,
            client_name,
            city,
            province,
            employment_term,
            employment_type,
            position_category,
            experience,
            show_on_job_portal,
            start_date,
            end_date,
            payrate_type,
            number_of_positions,
            regular_pay_rate,
            premium_pay_rate,
            bill_rate,
            preferred_payment_method,
            terms,
            markup,
            overtime_enabled,
            overtime_hours,
            overtime_bill_rate,
            overtime_pay_rate
          )
        `;

// Transform the response to match frontend expectations
export function formatCandidateAssignment(assignment: any) {
  const position = assignment.positions;

  // Convert assignment fields from snake_case to camelCase
  const formattedAssignment = {
    id: assignment.id,
    positionId: assignment.position_id,
    candidateId: assignment.candidate_id,
    startDate: assignment.start_date,
    endDate: assignment.end_date,
    status: assignment.status,
    createdAt: assignment.created_at,
    updatedAt: assignment.updated_at,
    position: position
      ? {
          id: position.id,
          positionCode: position.position_code,
          title: position.title,
          clientName: position.client_name,
          city: position.city,
          province: position.province,
          employmentTerm: position.employment_term,
          employmentType: position.employment_type,
          positionCategory: position.position_category,
          experience: position.experience,
          showOnJobPortal: position.show_on_job_portal,
          startDate: position.start_date,
          endDate: position.end_date,
          regularPayRate: position.regular_pay_rate,
          premiumPayRate: position.premium_pay_rate,
          billRate: position.bill_rate,
          numberOfPositions: position.number_of_positions,
          markup: position.markup,
          overtimeEnabled: position.overtime_enabled,
          overtimeHours: position.overtime_hours,
          overtimeBillRate: position.overtime_bill_rate,
          overtimePayRate: position.overtime_pay_rate,
        }
      : null,
  };

  return formattedAssignment;
}

export type FormattedCandidateAssignment = ReturnType<
  typeof formatCandidateAssignment
>;

export function filterCandidateAssignments(
  formattedAssignments: FormattedCandidateAssignment[],
  {
    search,
    employmentType,
    positionCategory,
  }: { search: string; employmentType: string; positionCategory: string }
): FormattedCandidateAssignment[] {
  if (search && search.trim()) {
    const searchTerm = search.trim().toLowerCase();
    formattedAssignments = formattedAssignments.filter((assignment) => {
      const pos = assignment.position;
      if (!pos) return false;

      return (
        pos.title?.toLowerCase().includes(searchTerm) ||
        pos.clientName?.toLowerCase().includes(searchTerm) ||
        pos.city?.toLowerCase().includes(searchTerm) ||
        pos.province?.toLowerCase().includes(searchTerm) ||
        pos.positionCode?.toLowerCase().includes(searchTerm)
      );
    });
  }

  if (employmentType && employmentType !== "all") {
    formattedAssignments = formattedAssignments.filter((assignment) => {
      const pos = assignment.position;
      if (!pos) return false;

      if (employmentType === "Full-Time")
        return pos.employmentType === "Full-time";
      if (employmentType === "Part-Time")
        return pos.employmentType === "Part-time";
      if (employmentType === "Contract")
        return pos.employmentTerm === "Contract";
      return true;
    });
  }

  if (positionCategory && positionCategory !== "all") {
    formattedAssignments = formattedAssignments.filter((assignment) => {
      const pos = assignment.position;
      if (!pos) return false;

      if (positionCategory === "AZ")
        return pos.positionCategory === "Driver" && pos.title?.includes("AZ");
      if (positionCategory === "DZ")
        return pos.positionCategory === "Driver" && pos.title?.includes("DZ");
      if (positionCategory === "Admin")
        return pos.positionCategory === "Office";
      if (positionCategory === "General Labour")
        return pos.positionCategory === "Other";
      if (positionCategory === "Warehouse")
        return pos.positionCategory === "Warehouse";
      return pos.positionCategory === positionCategory;
    });
  }

  return formattedAssignments;
}

export function sortCandidateAssignments(
  formattedAssignments: FormattedCandidateAssignment[]
): void {
  formattedAssignments.sort((a, b) => {
    // Priority order: active (1), upcoming (2), completed (3)
    const statusPriority = {
      active: 1,
      upcoming: 2,
      completed: 3,
    };

    const aPriority =
      statusPriority[a.status as keyof typeof statusPriority] || 4;
    const bPriority =
      statusPriority[b.status as keyof typeof statusPriority] || 4;

    // First sort by status priority
    if (aPriority !== bPriority) {
      return aPriority - bPriority;
    }

    // For same status, sort by start date
    if (a.status === "upcoming" && b.status === "upcoming") {
      // For upcoming assignments, sort by start date (earliest first)
      const aDate = new Date(a.startDate || "");
      const bDate = new Date(b.startDate || "");
      return aDate.getTime() - bDate.getTime();
    }

    if (a.status === "active" && b.status === "active") {
      // For active assignments, sort by start date (most recent first)
      const aDate = new Date(a.startDate || "");
      const bDate = new Date(b.startDate || "");
      return bDate.getTime() - aDate.getTime();
    }

    if (a.status === "completed" && b.status === "completed") {
      // For completed assignments, sort by end date (most recent first)
      const aDate = new Date(a.endDate || a.startDate || "");
      const bDate = new Date(b.endDate || b.startDate || "");
      return bDate.getTime() - aDate.getTime();
    }

    // Default case: maintain order
    return 0;
  });
}
