import type { useClientViewState } from "./useClientViewState";
import type { useClientViewHooks } from "./useClientViewHooks";

export function createViewActions(
  ctx: ReturnType<typeof useClientViewState> &
    ReturnType<typeof useClientViewHooks>
) {
  const { id, navigate, setConsentPagination } = ctx;
  // Pagination handlers for consent records
  const handleConsentPageChange = (page: number) => {
    setConsentPagination((prev) => ({ ...prev, currentPage: page }));
  };

  const handleEditClient = () => {
    if (!id) return;
    navigate(`/client-management/edit/${id}`);
  };

  return { handleConsentPageChange, handleEditClient };
}
