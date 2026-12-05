import { Eye } from "lucide-react";
import { StatusBadge } from "../../../components/StatusBadge";
import type { useConsentDetailState } from "./useConsentDetailState";
import type { createConsentDetailFormat } from "./createConsentDetailFormat";
import type { createConsentDetailPreview } from "./createConsentDetailPreview";

export function ConsentDocumentCard(
  props: Pick<
    ReturnType<typeof useConsentDetailState>,
    "loading" | "document" | "t" | "loadingPdf"
  > &
    Pick<ReturnType<typeof createConsentDetailFormat>, "formatDate"> &
    Pick<ReturnType<typeof createConsentDetailPreview>, "handlePreviewDocument">
) {
  const {
    document,
    formatDate,
    handlePreviewDocument,
    loading,
    loadingPdf,
    t,
  } = props;
  return (
    <>
      {/* Document info card */}
      {loading ? (
        <div className="modern-document-card">
          <div className="modern-doc-header">
            <div className="modern-doc-info">
              <div className="skeleton-text modern-doc-title-skeleton"></div>
              <div className="modern-doc-meta">
                <div className="skeleton-text modern-doc-date-skeleton"></div>
                <span className="modern-doc-divider">•</span>
                <div className="skeleton-badge modern-doc-status-skeleton"></div>
              </div>
            </div>
            <div className="skeleton-text modern-doc-btn-skeleton"></div>
          </div>
        </div>
      ) : (
        document && (
          <div className="modern-document-card">
            <div className="modern-doc-header">
              <div className="modern-doc-info">
                <h3 className="modern-doc-title">{document.fileName}</h3>
                <div className="modern-doc-meta">
                  <span className="modern-doc-date">
                    {t("consent.detail.created")}{" "}
                    {formatDate(document.createdAt)}
                  </span>
                  <span className="modern-doc-divider">•</span>
                  <StatusBadge
                    variant="plain"
                    baseClass="modern-doc-status"
                    tone={document.isActive ? "active" : "inactive"}
                    label={
                      document.isActive
                        ? t("consent.filters.active")
                        : t("consent.filters.inactive")
                    }
                  />
                </div>
              </div>
              <button
                className="modern-doc-preview-btn"
                onClick={handlePreviewDocument}
                disabled={loadingPdf}
                title={t("consent.detail.previewDocument")}
              >
                <Eye size={16} />
                <span>
                  {loadingPdf
                    ? t("consent.detail.loading")
                    : t("consent.detail.preview")}
                </span>
              </button>
            </div>
          </div>
        )
      )}
    </>
  );
}
