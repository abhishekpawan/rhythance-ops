import { useState } from "react";
import { ClientData } from "../../../services/api/client";
import { ConsentRecordWithDocument } from "../../../services/api/consent";

export function useClientViewState() {
  const [client, setClient] = useState<ClientData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    itemsPerPage: 10,
  });

  return {
    client,
    setClient,
    loading,
    setLoading,
    error,
    setError,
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
