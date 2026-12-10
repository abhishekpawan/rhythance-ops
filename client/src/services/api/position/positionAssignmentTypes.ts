export interface AssignmentRecord {
  id: string;
  candidate_id: string;
  start_date: string;
  end_date?: string;
  status: "active" | "completed" | "upcoming" | "cancelled";
  updated_at: string;
  created_at: string;
  jobseekerProfile?: {
    employee_id: string;
    id: string;
    user_id: string;
    first_name: string;
    last_name: string;
    email: string;
    mobile?: string;
    billing_email?: string;
    is_inactive?: boolean;
    payment_method?: string;
    cash_deduction?: string;
    sin_payroll_hours_cap?: number | string | null;
    hst_gst?: string;
  };
}

export interface CandidateAssignment {
  id: string;
  positionId: string;
  candidateId: string;
  startDate: string;
  endDate?: string;
  status: "active" | "completed" | "upcoming" | "cancelled";
  createdAt: string;
  updatedAt: string;
  position?: {
    id: string;
    positionCode: string;
    title: string;
    clientName: string;
    city: string;
    province: string;
    employmentTerm: string;
    employmentType: string;
    positionCategory: string;
    experience: string;
    showOnJobPortal: boolean;
    startDate: string;
    endDate?: string;
    regularPayRate?: string;
    billRate?: string;
    numberOfPositions: number;
  } | null;
}

export interface CandidateAssignmentsResponse {
  candidate: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  statusCounts: {
    active: number;
    completed: number;
    upcoming: number;
    total: number;
  };
  assignments: CandidateAssignment[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface CandidateAssignmentFilters {
  page?: number;
  limit?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  employmentType?: string;
  positionCategory?: string;
}
