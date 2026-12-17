import { useState } from "react";
import { FullJobseekerProfile, PDFCache } from "./profileTypes";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/language/language-provider";
import { CandidateAssignment } from "../../../services/api/position";
import { ConsentRecordWithDocument } from "../../../services/api/consent";

export function useProfileState() {
  const [profile, setProfile] = useState<FullJobseekerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [selectedPdfUrl, setSelectedPdfUrl] = useState<string | null>(null);
  const [selectedPdfName, setSelectedPdfName] = useState<string>("Document");
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);
  const [pdfCache, setPdfCache] = useState<PDFCache>({});
  const [loadingPdfs, setLoadingPdfs] = useState<boolean>(false);
  const [isEditConfirmationOpen, setIsEditConfirmationOpen] =
    useState<boolean>(false);
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] =
    useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isActivating, setIsActivating] = useState<boolean>(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState<boolean>(false);
  const [selectedStatus, setSelectedStatus] = useState<
    "pending" | "verified" | "rejected"
  >("pending");
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [rejectionReasonError, setRejectionReasonError] = useState<
    string | null
  >(null);
  const [expandedNotesIds, setExpandedNotesIds] = useState<Set<string>>(
    new Set()
  );
  const [showFullRejectionReason, setShowFullRejectionReason] =
    useState<boolean>(false);
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin, isRecruiter, isJobSeeker } = useAuth();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  // Add state for positions
  const [assignments, setAssignments] = useState<CandidateAssignment[]>([]);
  const [positionsLoading, setPositionsLoading] = useState<boolean>(true);
  const [positionsError, setPositionsError] = useState<string | null>(null);
  const [positionsPagination, setPositionsPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 6,
  });

  // Add state for consent records
  const [consentRecords, setConsentRecords] = useState<
    ConsentRecordWithDocument[]
  >([]);
  const [consentLoading, setConsentLoading] = useState<boolean>(true);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [consentPagination, setConsentPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 6,
  });

  return {
    profile,
    setProfile,
    loading,
    setLoading,
    error,
    setError,
    updateStatus,
    setUpdateStatus,
    downloadingDocId,
    setDownloadingDocId,
    downloadError,
    setDownloadError,
    selectedPdfUrl,
    setSelectedPdfUrl,
    selectedPdfName,
    setSelectedPdfName,
    isPdfModalOpen,
    setIsPdfModalOpen,
    pdfCache,
    setPdfCache,
    loadingPdfs,
    setLoadingPdfs,
    isEditConfirmationOpen,
    setIsEditConfirmationOpen,
    isDeleteConfirmationOpen,
    setIsDeleteConfirmationOpen,
    isDeleting,
    setIsDeleting,
    isActivating,
    setIsActivating,
    isStatusModalOpen,
    setIsStatusModalOpen,
    selectedStatus,
    setSelectedStatus,
    rejectionReason,
    setRejectionReason,
    rejectionReasonError,
    setRejectionReasonError,
    expandedNotesIds,
    setExpandedNotesIds,
    showFullRejectionReason,
    setShowFullRejectionReason,
    id,
    user,
    isAdmin,
    isRecruiter,
    isJobSeeker,
    navigate,
    t,
    language,
    assignments,
    setAssignments,
    positionsLoading,
    setPositionsLoading,
    positionsError,
    setPositionsError,
    positionsPagination,
    setPositionsPagination,
    consentRecords,
    setConsentRecords,
    consentLoading,
    setConsentLoading,
    consentError,
    setConsentError,
    consentPagination,
    setConsentPagination,
  };
}
