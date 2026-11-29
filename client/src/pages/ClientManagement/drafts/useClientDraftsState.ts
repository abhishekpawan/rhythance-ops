import { useState } from "react";
import { ClientData } from "../../../services/api/client";
import type { PaginationInfo } from "../clientPaging";

export function useClientDraftsState() {
  const [drafts, setDrafts] = useState<ClientData[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalFiltered: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [draftToDelete, setDraftToDelete] = useState<ClientData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filter states
  const [globalSearch, setGlobalSearch] = useState("");
  const [companyNameFilter, setCompanyNameFilter] = useState("");
  const [shortCodeFilter, setShortCodeFilter] = useState("");
  const [listNameFilter, setListNameFilter] = useState("");
  const [contactPersonFilter, setContactPersonFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState("");

  return {
    drafts,
    setDrafts,
    pagination,
    setPagination,
    loading,
    setLoading,
    error,
    setError,
    successMessage,
    setSuccessMessage,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    draftToDelete,
    setDraftToDelete,
    isDeleting,
    setIsDeleting,
    globalSearch,
    setGlobalSearch,
    companyNameFilter,
    setCompanyNameFilter,
    shortCodeFilter,
    setShortCodeFilter,
    listNameFilter,
    setListNameFilter,
    contactPersonFilter,
    setContactPersonFilter,
    dateFilter,
    setDateFilter,
    createdDateFilter,
    setCreatedDateFilter,
  };
}
