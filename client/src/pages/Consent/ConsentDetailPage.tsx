import { ArrowLeft, Send, Search } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import { Pagination } from "../../components/Pagination";
import { consentPageLabel, consentPaginationLabels } from "./consentPagination";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import PDFViewerModal from "../../components/PDFViewerModal";
import { ConsentRecordDetailModal } from "./ConsentRecordDetailModal";
import "../../styles/components/CommonTable.css";
import "../../styles/pages/ConsentListAndDetailPage.css";
import { useConsentDetailState } from "./detail/useConsentDetailState";
import { createConsentDetailFormat } from "./detail/createConsentDetailFormat";
import { createConsentDetailPreview } from "./detail/createConsentDetailPreview";
import { createConsentDetailTable } from "./detail/createConsentDetailTable";
import { useConsentDetailRecords } from "./detail/useConsentDetailRecords";
import { createConsentDetailActions } from "./detail/createConsentDetailActions";
import { ConsentDocumentCard } from "./detail/ConsentDocumentCard";
import { ConsentRecordsTableHead } from "./detail/ConsentRecordsTableHead";
import { ConsentRecordsTableBody } from "./detail/ConsentRecordsTableBody";

export function ConsentDetailPage() {
  const r_useConsentDetailState = useConsentDetailState();
  const r_createConsentDetailFormat = createConsentDetailFormat({
    ...r_useConsentDetailState,
  });
  const r_createConsentDetailPreview = createConsentDetailPreview({
    ...r_useConsentDetailState,
  });
  const r_createConsentDetailTable = createConsentDetailTable({
    ...r_useConsentDetailState,
  });
  const r_useConsentDetailRecords = useConsentDetailRecords({
    ...r_useConsentDetailState,
  });
  const r_createConsentDetailActions = createConsentDetailActions({
    ...r_useConsentDetailState,
    ...r_useConsentDetailRecords,
  });
  const view1 = {
    ...r_useConsentDetailState,
    ...r_createConsentDetailFormat,
    ...r_createConsentDetailPreview,
    ...r_createConsentDetailTable,
    ...r_useConsentDetailRecords,
    ...r_createConsentDetailActions,
  };
  const {
    document,
    documentId,
    error,
    formatDate,
    getStatusIcon,
    getTypeDisplay,
    handleBack,
    handleLimitChange,
    handlePageChange,
    handleResendEmails,
    isRecordDetailModalOpen,
    isResendModalOpen,
    isResending,
    loading,
    message,
    pagination,
    pdfDocumentName,
    pdfUrl,
    resetFilters,
    searchTerm,
    selectedRecordForDetail,
    selectedRecords,
    setIsRecordDetailModalOpen,
    setIsResendModalOpen,
    setPdfDocumentName,
    setPdfUrl,
    setSearchTerm,
    setSelectedRecordForDetail,
    setShowPdfModal,
    showPdfModal,
    t,
  } = view1;
  const view = view1;
  const paginationLabels = consentPaginationLabels(t, pagination, loading);

  if (!documentId) {
    return <div>{t("consent.detail.invalidDocumentId")}</div>;
  }

  return (
    <div className="page-container">
      <AppHeader
        title={t("consent.detail.title")}
        actions={
          <>
            {selectedRecords.size > 0 && (
              <button
                className="button primary button-icon"
                onClick={() => setIsResendModalOpen(true)}
                disabled={isResending}
              >
                <Send size={16} />
                <span>
                  {t("consent.detail.resendEmails")} ({selectedRecords.size})
                </span>
              </button>
            )}
            <button
              className="button secondary button-icon"
              onClick={handleBack}
            >
              <ArrowLeft size={16} />
              <span>{t("consent.detail.backToList")}</span>
            </button>
          </>
        }
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />

      <div className="content-container">
        <ConsentDocumentCard {...view} />

        <div className="card">
          <div className="card-header">
            <h2>{t("consent.detail.recipients")}</h2>
            <div className="card-actions">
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
                  className="button secondary button-icon"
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
              <ConsentRecordsTableHead {...view} />
              <ConsentRecordsTableBody {...view} />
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

      {/* Resend Confirmation Modal */}
      <ConfirmationModal
        isOpen={isResendModalOpen}
        title={t("consent.detail.resendEmailsModal.title")}
        message={t("consent.detail.resendEmailsModal.message", {
          count: selectedRecords.size,
        })}
        confirmText={
          isResending
            ? t("consent.detail.loading")
            : t("consent.detail.resendEmails")
        }
        cancelText={t("consent.detail.resendEmailsModal.cancel")}
        confirmButtonClass="primary"
        onConfirm={handleResendEmails}
        onCancel={() => setIsResendModalOpen(false)}
      />

      {/* PDF Viewer Modal */}
      {showPdfModal && document && pdfUrl && (
        <PDFViewerModal
          pdfUrl={pdfUrl}
          documentName={pdfDocumentName || document.fileName}
          isOpen={showPdfModal}
          onClose={() => {
            setShowPdfModal(false);
            setPdfUrl(null);
            setPdfDocumentName("");
          }}
        />
      )}

      {/* Record Detail Modal */}
      <ConsentRecordDetailModal
        isOpen={isRecordDetailModalOpen}
        record={selectedRecordForDetail}
        onClose={() => {
          setIsRecordDetailModalOpen(false);
          setSelectedRecordForDetail(null);
        }}
        formatDate={formatDate}
        getStatusIcon={getStatusIcon}
        getTypeDisplay={getTypeDisplay}
      />
    </div>
  );
}
