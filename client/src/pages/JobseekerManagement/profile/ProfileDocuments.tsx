import { DocumentRecord } from "../../../types/jobseeker";
import { FileText, Eye, Download, FileWarning } from "lucide-react";
import DocumentValidation from "../DocumentValidation";
import DocumentThumbnail from "../../../components/DocumentThumbnail";
import type { useProfileState } from "./useProfileState";
import type { useProfilePdfs } from "./useProfilePdfs";
import type { createProfileActions } from "./createProfileActions";

export function ProfileDocuments(
  props: Pick<
    ReturnType<typeof useProfileState>,
    | "t"
    | "downloadError"
    | "loadingPdfs"
    | "downloadingDocId"
    | "expandedNotesIds"
    | "pdfCache"
  > & {
    profile: NonNullable<ReturnType<typeof useProfileState>["profile"]>;
  } & Pick<
      ReturnType<typeof useProfilePdfs>,
      "handlePreviewDocument" | "handleDownloadDocument"
    > &
    Pick<ReturnType<typeof createProfileActions>, "toggleNotes">
) {
  const {
    downloadError,
    downloadingDocId,
    expandedNotesIds,
    handleDownloadDocument,
    handlePreviewDocument,
    loadingPdfs,
    pdfCache,
    profile,
    t,
    toggleNotes,
  } = props;
  return (
    <>
      <div className="documents-section section-card">
        <h2 className="section-title">
          {t("jobSeekerProfile.uploadedDocuments")}
        </h2>
        {downloadError && (
          <div className="error-message download-error">
            <p>{downloadError}</p>
          </div>
        )}
        {loadingPdfs && (
          <div className="loading-pdfs">
            <div className="pdf-loading-spinner"></div>
            <p>{t("jobSeekerProfile.loadingDocumentPreviews")}</p>
          </div>
        )}
        {profile?.documents && profile.documents.length > 0 ? (
          <div className="document-list">
            {(profile.documents || []).map(
              (doc: DocumentRecord, index: number) => {
                return (
                  <div key={doc.id || index} className="document-item">
                    <div className="document-content">
                      <FileText size={18} className="document-icon" />
                      <div className="document-info">
                        <p
                          className="document-name"
                          title={doc.documentFileName}
                        >
                          {doc.documentFileName ||
                            t("jobSeekerProfile.unnamedDocument")}
                        </p>
                        <p className="document-type">
                          {t("jobSeekerProfile.documentType", {
                            type: doc.documentType,
                          })}
                        </p>
                        {doc.documentTitle && (
                          <p className="document-title">
                            {t("jobSeekerProfile.documentTitle", {
                              title: doc.documentTitle,
                            })}
                          </p>
                        )}
                        {doc.documentNotes && (
                          <p className="document-notes">
                            {t("jobSeekerProfile.documentNotes", {
                              notes: doc.documentNotes,
                            })}
                          </p>
                        )}

                        <div className="document-actions">
                          <button
                            onClick={() =>
                              handlePreviewDocument(
                                doc.documentPath,
                                doc.documentFileName
                              )
                            }
                            className="button primary"
                          >
                            <Eye size={16} className="icon" />{" "}
                            {t("jobSeekerProfile.previewDocument")}
                          </button>
                          <button
                            onClick={() =>
                              handleDownloadDocument(
                                doc.documentPath,
                                doc.id,
                                doc.documentFileName
                              )
                            }
                            className="button primary"
                            disabled={downloadingDocId === doc.id}
                          >
                            {downloadingDocId === doc.id ? (
                              <>
                                <span className="download-spinner"></span>{" "}
                                {t("jobSeekerProfile.downloading")}...
                              </>
                            ) : (
                              <>
                                <Download size={16} className="icon" />{" "}
                                {t("jobSeekerProfile.downloadDocument")}
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <DocumentValidation
                        validation={doc.aiValidation}
                        notesExpanded={expandedNotesIds.has(doc.id || "")}
                        onToggleNotes={() => toggleNotes(doc.id)}
                      />
                    </div>

                    <div className="document-preview">
                      {doc.documentPath ? (
                        <DocumentThumbnail
                          url={pdfCache[doc.documentPath] || null}
                          fileName={doc.documentFileName}
                          filePath={doc.documentPath}
                          onClick={() =>
                            handlePreviewDocument(
                              doc.documentPath,
                              doc.documentFileName
                            )
                          }
                        />
                      ) : (
                        <div className="document-preview-placeholder">
                          <FileWarning
                            size={24}
                            className="document-preview-placeholder-icon"
                          />
                          <span>
                            {t("jobSeekerProfile.noPreviewAvailable")}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        ) : (
          <p className="empty-documents">
            {t("jobSeekerProfile.noDocumentsUploaded")}
          </p>
        )}
      </div>
    </>
  );
}
