import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { hasAnyExactAccessRole } from "../../../lib/auth";
import { DELETE_CLIENT_ROLES } from "../../../constants/accessControl";

export function useClientListHooks() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useAuth();
  const canDeleteClients = hasAnyExactAccessRole(user, DELETE_CLIENT_ROLES);

  return { navigate, location, user, canDeleteClients };
}
