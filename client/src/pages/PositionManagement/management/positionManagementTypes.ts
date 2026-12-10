import type { PositionData } from "../../../services/api/position";

export interface ExtendedPositionData extends PositionData {
  [key: string]: unknown;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}
