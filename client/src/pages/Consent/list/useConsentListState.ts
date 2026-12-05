import { useLanguage } from "../../../contexts/language/language-provider";
import { useAuth } from "../../../contexts/AuthContext";
import { useState } from "react";
import { ConsentDocument } from "../../../services/api/consent";
import { useNavigate } from "react-router-dom";
import { PaginationInfo } from "../consentPagination";

export function useConsentListState() {
  const { t } = useLanguage();
  const { isSuperAdmin } = useAuth();
  // State management
  const [documents, setDocuments] = useState<ConsentDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message] = useState<string | null>(null);
  const navigate = useNavigate();

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [fileNameFilter, setFileNameFilter] = useState("");
  const [uploaderFilter, setUploaderFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [recipientTypeFilter, setRecipientTypeFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  // Pagination state
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 25,
    total: 0,
    totalFiltered: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  return {
    t,
    isSuperAdmin,
    documents,
    setDocuments,
    loading,
    setLoading,
    error,
    setError,
    message,
    navigate,
    searchTerm,
    setSearchTerm,
    fileNameFilter,
    setFileNameFilter,
    uploaderFilter,
    setUploaderFilter,
    statusFilter,
    setStatusFilter,
    recipientTypeFilter,
    setRecipientTypeFilter,
    dateFilter,
    setDateFilter,
    pagination,
    setPagination,
  };
}
