import { useState } from "react";
import { ClientData } from "../../../services/api/client";
import {
  PositionData,
  PositionCandidate,
} from "../../../services/api/position";
import { AssignedJobseeker } from "./positionMatchingTypes";
import type { PaginationInfo } from "../positionPaging";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useNavigate, useSearchParams } from "react-router-dom";
import aiLoadingAnimation from "../../../assets/animations/aipoisitionmatching.json";

export function usePositionMatchingState() {
  // Client selection state
  const [clients, setClients] = useState<ClientData[]>([]);
  const [selectedClient, setSelectedClient] = useState<ClientData | null>(null);
  const [clientLoading, setClientLoading] = useState(false);

  // Position selection state
  const [positions, setPositions] = useState<PositionData[]>([]);
  const [selectedPosition, setSelectedPosition] = useState<PositionData | null>(
    null
  );
  const [candidates, setCandidates] = useState<PositionCandidate[]>([]);
  const [assignedJobseekers, setAssignedJobseekers] = useState<
    AssignedJobseeker[]
  >([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    totalFiltered: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [positionsLoading, setPositionsLoading] = useState(false);
  const [assignmentLoading, setAssignmentLoading] = useState<string | null>(
    null
  );
  const [assignedJobseekersLoading, setAssignedJobseekersLoading] =
    useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [weekendAvailabilityOnly, setWeekendAvailabilityOnly] = useState(false);

  // Status message state for AppHeader
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<"success" | "error" | "pending">(
    "success"
  );

  const { user } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const animationData = aiLoadingAnimation;

  // Email notification control
  const [sendEmailOnAssign, setSendEmailOnAssign] = useState<boolean>(true);
  const [sendEmailOnRemove, setSendEmailOnRemove] = useState<boolean>(true);
  const [modalSendEmail, setModalSendEmail] = useState<boolean>(true);

  // Confirmation modal state
  const [confirmationModal, setConfirmationModal] = useState<{
    isOpen: boolean;
    action: "assign" | "remove" | null;
    candidate: PositionCandidate | AssignedJobseeker | null;
  }>({
    isOpen: false,
    action: null,
    candidate: null,
  });

  return {
    clients,
    setClients,
    selectedClient,
    setSelectedClient,
    clientLoading,
    setClientLoading,
    positions,
    setPositions,
    selectedPosition,
    setSelectedPosition,
    candidates,
    setCandidates,
    assignedJobseekers,
    setAssignedJobseekers,
    pagination,
    setPagination,
    candidatesLoading,
    setCandidatesLoading,
    positionsLoading,
    setPositionsLoading,
    assignmentLoading,
    setAssignmentLoading,
    assignedJobseekersLoading,
    setAssignedJobseekersLoading,
    loadingMessageIndex,
    setLoadingMessageIndex,
    searchTerm,
    setSearchTerm,
    experienceFilter,
    setExperienceFilter,
    availabilityFilter,
    setAvailabilityFilter,
    onlyAvailable,
    setOnlyAvailable,
    weekendAvailabilityOnly,
    setWeekendAvailabilityOnly,
    statusMessage,
    setStatusMessage,
    statusType,
    setStatusType,
    user,
    language,
    t,
    navigate,
    searchParams,
    animationData,
    sendEmailOnAssign,
    setSendEmailOnAssign,
    sendEmailOnRemove,
    setSendEmailOnRemove,
    modalSendEmail,
    setModalSendEmail,
    confirmationModal,
    setConfirmationModal,
  };
}
