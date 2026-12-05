import { Plus, Search } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import { Pagination } from "../../components/Pagination";
import { consentPageLabel, consentPaginationLabels } from "./consentPagination";
import "../../styles/components/CommonTable.css";
import "../../styles/pages/ConsentListAndDetailPage.css";
import { useConsentListState } from "./list/useConsentListState";
import { createConsentListDisplay } from "./list/createConsentListDisplay";
import { createConsentListPaging } from "./list/createConsentListPaging";
import { useConsentListDocuments } from "./list/useConsentListDocuments";
import { createConsentListActions } from "./list/createConsentListActions";
import { ConsentListTableHead } from "./list/ConsentListTableHead";
import { ConsentListTableBody } from "./list/ConsentListTableBody";

export function ConsentListPage() {
  const r_useConsentListState = useConsentListState();
  const r_createConsentListDisplay = createConsentListDisplay({
    ...r_useConsentListState,
  });
  const r_createConsentListPaging = createConsentListPaging({
    ...r_useConsentListState,
  });
  const r_useConsentListDocuments = useConsentListDocuments({
    ...r_useConsentListState,
  });
  const r_createConsentListActions = createConsentListActions({
    ...r_useConsentListState,
  });
  const view1 = {
    ...r_useConsentListState,
    ...r_createConsentListDisplay,
    ...r_createConsentListPaging,
    ...r_useConsentListDocuments,
    ...r_createConsentListActions,
  };
  const {
    error,
    handleCreateConsent,
    handleLimitChange,
    handlePageChange,
    isSuperAdmin,
    loading,
    message,
    pagination,
    resetFilters,
    searchTerm,
    setSearchTerm,
    t,
  } = view1;
  const view = view1;
  const paginationLabels = consentPaginationLabels(t, pagination, loading);

  return (
    <div className="page-container">
      <AppHeader
        title={t("consent.management.title")}
        actions={
          isSuperAdmin ? (
            <button
              className="button primary button-icon"
              onClick={handleCreateConsent}
            >
              <Plus size={16} />
              <span>{t("consent.management.newRequest")}</span>
            </button>
          ) : undefined
        }
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />

      <div className="content-container">
        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        <div className="card">
          <div className="card-header">
            <h2>{t("consent.management.documents")}</h2>
            <div className="filter-container">
              <div className="search-box">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  placeholder={t("consent.management.globalSearch")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                <button
                  className="button secondary button-icon reset-filters-btn"
                  onClick={resetFilters}
                >
                  <span>{t("consent.management.resetFilters")}</span>
                </button>
              </div>
            </div>
          </div>

          <Pagination
            position="top"
            pagination={pagination}
            labels={paginationLabels}
            onLimitChange={handleLimitChange}
          />

          <div className="table-container">
            <table className="common-table">
              <ConsentListTableHead {...view} />
              <ConsentListTableBody {...view} />
            </table>
          </div>

          {!loading && (
            <Pagination
              position="bottom"
              pagination={pagination}
              labels={paginationLabels}
              onPageChange={handlePageChange}
              pageLabel={consentPageLabel(t)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
