import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import type { usePositionCreateProps } from "./usePositionCreateProps";

export function usePositionCreateState(
  ctx: ReturnType<typeof usePositionCreateProps>
) {
  const { defaultSubcategory } = ctx;
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [positionId, setPositionId] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState(
    t("positionCreate.createPosition")
  );
  const [minEndDate, setMinEndDate] = useState<string>("");
  const [isSubcategory, setIsSubcategory] =
    useState<boolean>(defaultSubcategory);

  return {
    navigate,
    location,
    params,
    t,
    loading,
    setLoading,
    saving,
    setSaving,
    error,
    setError,
    success,
    setSuccess,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    showExitConfirmation,
    setShowExitConfirmation,
    draftId,
    setDraftId,
    positionId,
    setPositionId,
    lastSaved,
    setLastSaved,
    pageTitle,
    setPageTitle,
    minEndDate,
    setMinEndDate,
    isSubcategory,
    setIsSubcategory,
  };
}
