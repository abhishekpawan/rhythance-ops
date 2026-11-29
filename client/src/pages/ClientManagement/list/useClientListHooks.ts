import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import { DELETE_CLIENT_ROLES } from "../../../constants/accessControl";
import { useLanguage } from "../../../contexts/language/language-provider";

export function useClientListHooks() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useAuth();
  const canDeleteClients = hasAnyExactAccessRole(user, DELETE_CLIENT_ROLES);

  return { navigate, location, user, canDeleteClients, t };
}
