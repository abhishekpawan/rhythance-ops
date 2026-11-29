import { FileText, Plus } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import "../../styles/components/CommonTable.css";
import "../../styles/pages/ClientManagement.css";
import { useClientListHooks } from "./list/useClientListHooks";
import { useClientListState } from "./list/useClientListState";
import { createListFilters } from "./list/createListFilters";
import { useClientFetch } from "./list/useClientFetch";
import { useClientListEffects } from "./list/useClientListEffects";
import { createListActions } from "./list/createListActions";
import { ClientListHeader } from "./list/ClientListHeader";
import { Pagination } from "../../components/Pagination";
import { clientPaginationLabels } from "./clientPaginationLabels";
import { ClientTableHead } from "./list/ClientTableHead";
import { ClientTableBody } from "./list/ClientTableBody";
import { ClientListModals } from "./list/ClientListModals";

// The client list. Its state and functions live in ./list: the hooks and factories below are called in the order
// the code stood in this component, then each screen section reads what it uses from the props it gets.
export function ClientManagement() {
  const r_useClientListHooks = useClientListHooks();
  const r_useClientListState = useClientListState();
  const r_createListFilters = createListFilters({
    ...r_useClientListState,
    t: r_useClientListHooks.t,
  });
  const r_useClientFetch = useClientFetch({ ...r_useClientListState });
  const r_useClientListEffects = useClientListEffects({
    ...r_useClientListState,
    ...r_useClientFetch,
    ...r_useClientListHooks,
  });
  const r_createListActions = createListActions({
    ...r_useClientListHooks,
    ...r_useClientListState,
    ...r_createListFilters,
  });
  const view1 = {
    ...r_useClientListHooks,
    ...r_useClientListState,
    ...r_createListFilters,
    ...r_useClientFetch,
    ...r_useClientListEffects,
    ...r_createListActions,
  };
  const { error, handleCreateClient, handleViewDrafts, message, t } = view1;
  const view = view1;
  const paginationLabels = clientPaginationLabels(
    t,
    view.pagination,
    view.pagination.total
  );

  return (
    <div className="page-container">
      <AppHeader
        title={t("navigation.clientManagement")}
        actions={
          <>
            <button
              className="button secondary button-icon"
              onClick={handleViewDrafts}
            >
              <FileText size={16} />
              <span>{t("clientManagement.list.viewDrafts")}</span>
            </button>
            <button
              className="button primary button-icon"
              onClick={handleCreateClient}
            >
              <Plus size={16} />
              <span>{t("clientManagement.list.newClient")}</span>
            </button>
          </>
        }
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />

      <div className="content-container">
        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        <div className="card">
          <ClientListHeader
            resetFilters={view.resetFilters}
            searchTerm={view.searchTerm}
            setSearchTerm={view.setSearchTerm}
          />

          <Pagination
            position="top"
            pagination={view.pagination}
            labels={paginationLabels}
            onLimitChange={view.handleLimitChange}
          />

          <div className="table-container">
            <table className="common-table">
              <ClientTableHead
                companyNameFilter={view.companyNameFilter}
                contactFilter={view.contactFilter}
                emailFilter={view.emailFilter}
                listNameFilter={view.listNameFilter}
                listNameFilterOptions={view.listNameFilterOptions}
                mobileFilter={view.mobileFilter}
                paymentCycleFilter={view.paymentCycleFilter}
                paymentMethodFilter={view.paymentMethodFilter}
                setCompanyNameFilter={view.setCompanyNameFilter}
                setContactFilter={view.setContactFilter}
                setEmailFilter={view.setEmailFilter}
                setListNameFilter={view.setListNameFilter}
                setMobileFilter={view.setMobileFilter}
                setPaymentCycleFilter={view.setPaymentCycleFilter}
                setPaymentMethodFilter={view.setPaymentMethodFilter}
                setShortCodeFilter={view.setShortCodeFilter}
                shortCodeFilter={view.shortCodeFilter}
              />
              <ClientTableBody
                canDeleteClients={view.canDeleteClients}
                clients={view.clients}
                getFieldValue={view.getFieldValue}
                handleDeleteClick={view.handleDeleteClick}
                handleEditClick={view.handleEditClick}
                handleViewClient={view.handleViewClient}
                loading={view.loading}
                pagination={view.pagination}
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

      <ClientListModals
        clientToDelete={view.clientToDelete}
        clientToEdit={view.clientToEdit}
        deleteError={view.deleteError}
        getFieldValue={view.getFieldValue}
        handleCancelDelete={view.handleCancelDelete}
        handleCancelEdit={view.handleCancelEdit}
        handleConfirmDelete={view.handleConfirmDelete}
        handleConfirmEdit={view.handleConfirmEdit}
        isDeleteModalOpen={view.isDeleteModalOpen}
        isDeleting={view.isDeleting}
        isEditModalOpen={view.isEditModalOpen}
      />
    </div>
  );
}
