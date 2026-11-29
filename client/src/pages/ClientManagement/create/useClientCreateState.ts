import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useState } from "react";
import { useLanguage } from "../../../contexts/language/language-provider";
import { DropdownOption } from "../../../components/CustomDropdown";
import { createNullTracker } from "../clientFormData";

export function useClientCreateState() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState(() =>
    t("clientForm.titles.createClient")
  );
  const [clientManagerOptions, setClientManagerOptions] = useState<
    DropdownOption[]
  >([]);
  const [clientRepresentativeOptions, setClientRepresentativeOptions] =
    useState<DropdownOption[]>([]);
  const [salesPersonOptions, setSalesPersonOptions] = useState<
    DropdownOption[]
  >([]);
  const [accountingPersonOptions, setAccountingPersonOptions] = useState<
    DropdownOption[]
  >([]);
  const [accountingManagerOptions, setAccountingManagerOptions] = useState<
    DropdownOption[]
  >([]);
  const [listNameOptions, setListNameOptions] = useState<DropdownOption[]>([]);
  const [nulls] = useState(createNullTracker); // text fields the saved row holds as null

  // Get ID from URL params or location state
  const idFromParams = params.id;
  const idFromLocation = location.state?.id;
  const id = idFromParams || idFromLocation;

  return {
    navigate,
    location,
    params,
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
    clientId,
    setClientId,
    lastSaved,
    setLastSaved,
    pageTitle,
    setPageTitle,
    clientManagerOptions,
    setClientManagerOptions,
    clientRepresentativeOptions,
    setClientRepresentativeOptions,
    salesPersonOptions,
    setSalesPersonOptions,
    accountingPersonOptions,
    setAccountingPersonOptions,
    accountingManagerOptions,
    setAccountingManagerOptions,
    listNameOptions,
    setListNameOptions,
    nulls,
    idFromParams,
    idFromLocation,
    id,
  };
}
