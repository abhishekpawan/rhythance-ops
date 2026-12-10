import type { PositionData } from "./positionTypes";

export interface PositionDraftResponse {
  draft: PositionData | null;
  lastUpdated: string | null;
}

export interface PositionDraft {
  id: string;
  userId: string;
  title?: string;
  clientName?: string;
  positionCode?: string;
  positionNumber?: string;
  startDate?: string;
  showOnJobPortal?: boolean;
  createdAt: string;
  lastUpdated: string;
  createdByUserId: string;
  updatedAt: string;
  updatedByUserId: string;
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

export interface PositionDraftFilters {
  page?: number;
  limit?: number;
  search?: string;
  titleFilter?: string;
  clientFilter?: string;
  positionIdFilter?: string;
  positionCodeFilter?: string;
  creatorFilter?: string;
  updaterFilter?: string;
  dateFilter?: string;
  createdDateFilter?: string;
  startDateFilter?: string;
}

export interface PaginatedPositionDraftResponse {
  drafts: PositionDraft[];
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
