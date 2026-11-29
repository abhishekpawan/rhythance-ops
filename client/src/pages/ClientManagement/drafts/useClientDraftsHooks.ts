import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";

export function useClientDraftsHooks() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return { navigate, t };
}
