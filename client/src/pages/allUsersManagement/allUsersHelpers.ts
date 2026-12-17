export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalFiltered: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// Helper function to get user type badge class
export const getUserTypeBadgeClass = (userType: string | undefined): string => {
  if (!userType) return "default";
  return userType.toLowerCase();
};
