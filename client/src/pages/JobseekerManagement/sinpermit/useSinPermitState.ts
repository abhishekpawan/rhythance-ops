import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import { SinWorkPermitProfile, PaginationInfo } from "./sinPermitTypes";
import { useAuth } from "../../../contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";

export function useSinPermitState() {
  const { t, language } = useLanguage();
  const [profiles, setProfiles] = useState<SinWorkPermitProfile[]>([]);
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
  const [message, setMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [phoneFilter, setPhoneFilter] = useState("");
  const [sinNumberFilter, setSinNumberFilter] = useState("");
  const [sinExpiryFilter, setSinExpiryFilter] = useState("");
  const [workPermitUciFilter, setWorkPermitUciFilter] = useState("");
  const [workPermitExpiryFilter, setWorkPermitExpiryFilter] = useState("");
  const [sinExpiryStatusFilter, setSinExpiryStatusFilter] = useState("all");
  const [workPermitExpiryStatusFilter, setWorkPermitExpiryStatusFilter] =
    useState("all");
  const { isAdmin, isRecruiter } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return {
    t,
    language,
    profiles,
    setProfiles,
    pagination,
    setPagination,
    loading,
    setLoading,
    error,
    setError,
    message,
    setMessage,
    searchTerm,
    setSearchTerm,
    nameFilter,
    setNameFilter,
    emailFilter,
    setEmailFilter,
    phoneFilter,
    setPhoneFilter,
    sinNumberFilter,
    setSinNumberFilter,
    sinExpiryFilter,
    setSinExpiryFilter,
    workPermitUciFilter,
    setWorkPermitUciFilter,
    workPermitExpiryFilter,
    setWorkPermitExpiryFilter,
    sinExpiryStatusFilter,
    setSinExpiryStatusFilter,
    workPermitExpiryStatusFilter,
    setWorkPermitExpiryStatusFilter,
    isAdmin,
    isRecruiter,
    navigate,
    location,
  };
}
