import { useParams, useNavigate } from "react-router-dom";
import { useLanguage } from "../../../contexts/language/language-provider";

export function useClientViewHooks() {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  return { id, navigate, t };
}
