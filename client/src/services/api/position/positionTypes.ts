export interface SubcategoryPositionDetailRow {
  subcategoryPosition: string;
  payrateType: string;
  numberOfPositions: number;
  regularPayRate: string;
  premiumPayRate?: string;
  markup?: string;
  billRate: string;
}

export interface PositionData {
  id?: string;

  // Basic Details
  client?: string; // Client ID
  clientName?: string; // For display only
  title?: string;
  positionCode?: string;
  startDate?: string;
  endDate?: string;
  showOnJobPortal?: boolean;
  stat?: boolean;
  clientManager?: string;
  salesManager?: string;
  positionNumber?: string;
  description?: string;

  // Address Details
  streetAddress?: string;
  city?: string;
  province?: string;
  postalCode?: string;

  // Employment Categorization
  employmentTerm?: string; // Permanent/Contract/Temporary
  employmentType?: string; // Full-Time/Part-Time
  positionCategory?: string; // Admin/AZ/etc.
  experience?: string;

  // Documents Required
  documentsRequired?: {
    license?: boolean;
    driverAbstract?: boolean;
    tdgCertificate?: boolean;
    sin?: boolean;
    immigrationStatus?: boolean;
    passport?: boolean;
    cvor?: boolean;
    resume?: boolean;
    articlesOfIncorporation?: boolean;
    directDeposit?: boolean;
  };

  // Position Details
  payrateType?: string; // Hourly/Daily/Monthly
  numberOfPositions?: number;
  regularPayRate?: string;
  premiumPayRate?: string;
  markup?: string;
  billRate?: string;

  // Overtime
  overtimeEnabled?: boolean;
  overtimeHours?: string;
  overtimeBillRate?: string;
  overtimePayRate?: string;

  // Payment & Billings
  preferredPaymentMethod?: string;
  terms?: string;

  // Notes & Task
  notes?: string;
  assignedTo?: string;
  projCompDate?: string;
  taskTime?: string;

  // Assignment Management
  assignedJobseekers?: string[];

  // Subcategory flag – invoicing-only positions excluded from matching
  isSubcategory?: boolean;
  subcategoryPosition?: string[] | null;
  subcategoryPositionDetails?: SubcategoryPositionDetailRow[];

  // Metadata
  isDraft?: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastUpdated?: string;
}

export interface PositionResponse {
  success: boolean;
  message: string;
  position: PositionData;
}

export interface PositionPaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  positionIdFilter?: string;
  positionNumberFilter?: string;
  titleFilter?: string;
  clientFilter?: string;
  locationFilter?: string;
  employmentTermFilter?: string;
  employmentTypeFilter?: string;
  positionCategoryFilter?: string;
  experienceFilter?: string;
  showOnPortalFilter?: string;
  dateFilter?: string;
  isSubcategoryFilter?: string;
}

export interface PaginatedPositionResponse {
  positions: PositionData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalFiltered: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// Client Positions Interface and API
export interface ClientPositionFilters {
  page?: number;
  limit?: number;
  search?: string;
  positionIdFilter?: string;
  positionNumberFilter?: string;
  titleFilter?: string;
  locationFilter?: string;
  employmentTermFilter?: string;
  employmentTypeFilter?: string;
  positionCategoryFilter?: string;
  experienceFilter?: string;
  showOnPortalFilter?: string;
  dateFilter?: string;
  showAllSiblings?: string;
}

export interface ClientPositionsResponse {
  positions: PositionData[];
  client: {
    id: string;
    companyName: string;
    clientManager: string;
    accountingPerson: string;
    salesPerson: string;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalFiltered: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

/**
 * What a draft save sends: the form's values as they are held. A draft opened again can hold null where the table holds
 * nothing (a field nobody typed), and it goes back as null (inbox 136).
 */
export type PositionDraftData = {
  [K in keyof PositionData]?: PositionData[K] | null;
};
