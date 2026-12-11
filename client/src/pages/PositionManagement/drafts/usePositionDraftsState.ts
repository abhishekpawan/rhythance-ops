import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import { PositionDraft } from "../../../services/api/position";
import type { PaginationInfo } from "../positionPaging";

export function usePositionDraftsState() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const [drafts, setDrafts] = useState<PositionDraft[]>([]);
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
  const [titleFilter, setTitleFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [positionIdFilter, setPositionIdFilter] = useState("");
  const [positionCodeFilter, setPositionCodeFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("");
  const [updaterFilter, setUpdaterFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState("");
  const [startDateFilter, setStartDateFilter] = useState("");

  return {
    navigate,
    language,
    t,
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
    titleFilter,
    setTitleFilter,
    clientFilter,
    setClientFilter,
    positionIdFilter,
    setPositionIdFilter,
    positionCodeFilter,
    setPositionCodeFilter,
    creatorFilter,
    setCreatorFilter,
    updaterFilter,
    setUpdaterFilter,
    dateFilter,
    setDateFilter,
    createdDateFilter,
    setCreatedDateFilter,
    startDateFilter,
    setStartDateFilter,
  };
}
