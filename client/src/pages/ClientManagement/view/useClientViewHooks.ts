import { useParams, useNavigate } from "react-router-dom";

export function useClientViewHooks() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  return { id, navigate };
}
