import { useLanguage } from "../../../contexts/language/language-provider";
import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import type { ExtendedPositionData } from "../positionRowCase";

export function usePositionViewState() {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [position, setPosition] = useState<ExtendedPositionData | null>(null);
  const [assignedJobseekers, setAssignedJobseekers] = useState<
    {
      id: string;
      name: string;
      email: string;
      mobile?: string;
      isInactive?: boolean;
    }[]
  >([]);
  const [assignedJobseekersLoading, setAssignedJobseekersLoading] =
    useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditConfirmation, setShowEditConfirmation] = useState(false);

  return {
    language,
    t,
    navigate,
    id,
    position,
    setPosition,
    assignedJobseekers,
    setAssignedJobseekers,
    assignedJobseekersLoading,
    setAssignedJobseekersLoading,
    loading,
    setLoading,
    error,
    setError,
    showEditConfirmation,
    setShowEditConfirmation,
  };
}
