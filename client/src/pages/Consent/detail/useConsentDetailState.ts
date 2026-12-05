import { useLanguage } from "../../../contexts/language/language-provider";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { ConsentDocument, ConsentRecord } from "../../../services/api/consent";
import { PaginationInfo } from "../consentPagination";

export function useConsentDetailState() {
  const { t } = useLanguage();
  const { documentId } = useParams<{ documentId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  // State management
  const [document, setDocument] = useState<ConsentDocument | null>(null);
  const [records, setRecords] = useState<ConsentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [nameFilter, setNameFilter] = useState("");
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

  // Selection and resend state
  const [selectedRecords, setSelectedRecords] = useState<Set<string>>(
    new Set()
  );
  const [isResendModalOpen, setIsResendModalOpen] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // PDF viewer state
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfDocumentName, setPdfDocumentName] = useState<string>("");

  // Record details state
  const [isRecordDetailModalOpen, setIsRecordDetailModalOpen] = useState(false);
  const [selectedRecordForDetail, setSelectedRecordForDetail] =
    useState<ConsentRecord | null>(null);

  return {
    t,
    documentId,
    navigate,
    location,
    document,
    setDocument,
    records,
    setRecords,
    loading,
    setLoading,
    error,
    setError,
    message,
    setMessage,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    nameFilter,
    setNameFilter,
    dateFilter,
    setDateFilter,
    pagination,
    setPagination,
    selectedRecords,
    setSelectedRecords,
    isResendModalOpen,
    setIsResendModalOpen,
    isResending,
    setIsResending,
    showPdfModal,
    setShowPdfModal,
    pdfUrl,
    setPdfUrl,
    loadingPdf,
    setLoadingPdf,
    pdfDocumentName,
    setPdfDocumentName,
    isRecordDetailModalOpen,
    setIsRecordDetailModalOpen,
    selectedRecordForDetail,
    setSelectedRecordForDetail,
  };
}
