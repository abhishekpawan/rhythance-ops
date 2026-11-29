// Main client interface - using camelCase since backend now returns camelCase
export interface ClientData {
  id?: string;
  companyName?: string;
  billingName?: string;
  shortCode?: string;
  listName?: string;
  website?: string;
  clientManager?: string;
  salesPerson?: string;
  accountingPerson?: string;
  accountingManager?: string;
  clientRep?: string;
  mergeInvoice?: boolean;
  currency?: string;
  workProvince?: string;
  wsibCode?: string | null;

  // Contact Details
  contactPersonName1?: string;
  emailAddress1?: string;
  mobile1?: string;
  contactPersonName2?: string;
  emailAddress2?: string;
  invoiceCC2?: boolean;
  mobile2?: string;
  contactPersonName3?: string;
  emailAddress3?: string;
  invoiceCC3?: boolean;
  mobile3?: string;
  dispatchDeptEmail?: string;
  invoiceCCDispatch?: boolean;
  accountsDeptEmail?: string;
  invoiceCCAccounts?: boolean;
  invoiceLanguage?: string;

  // Address Details
  streetAddress1?: string;
  city1?: string;
  province1?: string;
  postalCode1?: string;
  streetAddress2?: string;
  city2?: string;
  province2?: string;
  postalCode2?: string;
  streetAddress3?: string;
  city3?: string;
  province3?: string;
  postalCode3?: string;

  // Payment & Billings
  preferredPaymentMethod?: string;
  terms?: string;
  payCycle?: string;
  creditLimit?: string;
  notes?: string;

  // The four copy flags as the server answers them (it camel-cases the column names: invoice_cc2 is invoiceCc2, inbox
  // 98); the form's own names for the same flags are the invoiceCC... fields above
  invoiceCc2?: boolean;
  invoiceCc3?: boolean;
  invoiceCcDispatch?: boolean;
  invoiceCcAccounts?: boolean;

  // Metadata
  isDraft?: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastUpdated?: string;
  lastActivityAt?: string;
  isInactive?: boolean;
  createdByUserId?: string;
  updatedByUserId?: string;
  creatorDetails?: {
    id: string;
    email?: string;
    name: string;
    userType: string;
    createdAt: string;
  } | null;
  updaterDetails?: {
    id: string;
    email?: string;
    name: string;
    userType: string;
    updatedAt: string;
  } | null;
}

export interface ClientResponse {
  success: boolean;
  message: string;
  client: ClientData;
}

export interface ClientDraftResponse {
  draft: ClientData | null;
  lastUpdated: string | null;
}

export interface ClientPaginationParams {
  page?: number;
  limit?: number;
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

export interface PaginatedClientResponse {
  clients: ClientData[];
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

export interface ClientDraftPaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  companyNameFilter?: string;
  shortCodeFilter?: string;
  listNameFilter?: string;
  contactPersonFilter?: string;
  creatorFilter?: string;
  updaterFilter?: string;
  dateFilter?: string;
  createdDateFilter?: string;
}

export interface PaginatedClientDraftResponse {
  drafts: ClientData[];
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
