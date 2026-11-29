import { ArrowLeft } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import "../../styles/pages/ClientManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";
import { useClientDraftsHooks } from "./drafts/useClientDraftsHooks";
import { useClientDraftsState } from "./drafts/useClientDraftsState";
import { useClientDraftsFetch } from "./drafts/useClientDraftsFetch";
import { useClientDraftsEffects } from "./drafts/useClientDraftsEffects";
import { createDraftActions } from "./drafts/createDraftActions";
import { createDraftFilters } from "./drafts/createDraftFilters";
import { DraftsListHeader } from "./drafts/DraftsListHeader";
import { Pagination } from "../../components/Pagination";
import { clientPaginationLabels } from "./clientPaginationLabels";
import { DraftsTableHead } from "./drafts/DraftsTableHead";
import { DraftsTableBody } from "./drafts/DraftsTableBody";
import { DraftsDeleteModal } from "./drafts/DraftsDeleteModal";

// The client drafts list. Its state and functions live in ./drafts: the hooks and factories below are called in the
// order the code stood in this component, then each screen section reads what it uses from the props it gets.
export function ClientDrafts() {
  const r_useClientDraftsHooks = useClientDraftsHooks();
  const r_useClientDraftsState = useClientDraftsState();
  const r_useClientDraftsFetch = useClientDraftsFetch({
    ...r_useClientDraftsState,
  });
  const r_useClientDraftsEffects = useClientDraftsEffects({
    ...r_useClientDraftsFetch,
    ...r_useClientDraftsState,
  });
  const r_createDraftActions = createDraftActions({
    ...r_useClientDraftsHooks,
    ...r_useClientDraftsState,
  });
  const r_createDraftFilters = createDraftFilters({
    ...r_useClientDraftsState,
  });
  const view1 = {
    ...r_useClientDraftsHooks,
    ...r_useClientDraftsState,
    ...r_useClientDraftsFetch,
    ...r_useClientDraftsEffects,
    ...r_createDraftActions,
    ...r_createDraftFilters,
  };
  const { error, navigate, successMessage, t } = view1;
  const view = view1;
  const paginationLabels = clientPaginationLabels(
    t,
    view.pagination,
    view.pagination.totalFiltered
  );

  return (
    <div className="page-container">
      <AppHeader
        title={t("clientManagement.drafts.title")}
        actions={
          <button
            className="button button-icon"
            onClick={() => navigate("/client-management")}
          >
            <ArrowLeft size={16} />
            <span>{t("clientManagement.drafts.back")}</span>
          </button>
        }
        statusMessage={error || successMessage}
        statusType={error ? "error" : "success"}
      />

      <div className="content-container">
        <div className="card">
          <DraftsListHeader
            globalSearch={view.globalSearch}
            resetFilters={view.resetFilters}
            setGlobalSearch={view.setGlobalSearch}
          />

          <Pagination
            position="top"
            pagination={view.pagination}
            labels={paginationLabels}
            onLimitChange={view.handleLimitChange}
          />

          <div className="table-container">
            <table className="common-table">
              <DraftsTableHead
                companyNameFilter={view.companyNameFilter}
                contactPersonFilter={view.contactPersonFilter}
                createdDateFilter={view.createdDateFilter}
                dateFilter={view.dateFilter}
                listNameFilter={view.listNameFilter}
                setCompanyNameFilter={view.setCompanyNameFilter}
                setContactPersonFilter={view.setContactPersonFilter}
                setCreatedDateFilter={view.setCreatedDateFilter}
                setDateFilter={view.setDateFilter}
                setListNameFilter={view.setListNameFilter}
                setShortCodeFilter={view.setShortCodeFilter}
                shortCodeFilter={view.shortCodeFilter}
              />
              <DraftsTableBody
                drafts={view.drafts}
                getLastUpdatedDate={view.getLastUpdatedDate}
                handleDeleteDraft={view.handleDeleteDraft}
                handleEditDraft={view.handleEditDraft}
                loading={view.loading}
                navigate={view.navigate}
                pagination={view.pagination}
                resetFilters={view.resetFilters}
              />
            </table>
          </div>

          {!view.loading && (
            <Pagination
              position="bottom"
              pagination={view.pagination}
              labels={paginationLabels}
              onPageChange={view.handlePageChange}
              pageLabel={(page) => t("pagination.goToPage", { page })}
            />
          )}
        </div>
      </div>

      <DraftsDeleteModal
        draftToDelete={view.draftToDelete}
        handleConfirmDelete={view.handleConfirmDelete}
        isDeleteModalOpen={view.isDeleteModalOpen}
        isDeleting={view.isDeleting}
        setDraftToDelete={view.setDraftToDelete}
        setIsDeleteModalOpen={view.setIsDeleteModalOpen}
      />
    </div>
  );
}
