import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import { JobseekerDraft, PaginationInfo } from "./draftsTypes";

export function useDraftsState() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [drafts, setDrafts] = useState<JobseekerDraft[]>([]);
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
  const [success, setSuccess] = useState<string | null>(null);
  const [draftToDelete, setDraftToDelete] = useState<string | null>(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("");
  const [updaterFilter, setUpdaterFilter] = useState("");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [createdDateFilter, setCreatedDateFilter] = useState<string>("");

  return {
    navigate,
    t,
    language,
    drafts,
    setDrafts,
    pagination,
    setPagination,
    loading,
    setLoading,
    error,
    setError,
    success,
    setSuccess,
    draftToDelete,
    setDraftToDelete,
    showDeleteConfirmation,
    setShowDeleteConfirmation,
    searchTerm,
    setSearchTerm,
    emailFilter,
    setEmailFilter,
    creatorFilter,
    setCreatorFilter,
    updaterFilter,
    setUpdaterFilter,
    dateFilter,
    setDateFilter,
    createdDateFilter,
    setCreatedDateFilter,
  };
}
