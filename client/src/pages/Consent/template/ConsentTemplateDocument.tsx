import {
  Upload,
  History,
  Search,
  FileText,
  Clock,
  FileCheck,
} from "lucide-react";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { useConsentTemplateData } from "./useConsentTemplateData";
import type { createConsentTemplateMapper } from "./createConsentTemplateMapper";
import type { createConsentTemplateDocumentHandlers } from "./createConsentTemplateDocumentHandlers";

export function ConsentTemplateDocument(
  props: Pick<
    ReturnType<typeof useConsentTemplateState>,
    | "t"
    | "documentSource"
    | "setDocumentSource"
    | "setSelectedDocumentId"
    | "setSelectedDocumentPath"
    | "setSelectedDocumentName"
    | "setSelectedFile"
    | "setPdfUrl"
    | "setError"
    | "documentSearch"
    | "setDocumentSearch"
    | "loadingDocuments"
    | "selectedDocumentId"
    | "selectedFile"
  > &
    Pick<ReturnType<typeof useConsentTemplateData>, "resetMapper"> &
    Pick<ReturnType<typeof createConsentTemplateMapper>, "filteredDocuments"> &
    Pick<
      ReturnType<typeof createConsentTemplateDocumentHandlers>,
      "handleSelectExistingDocument" | "handleFileChange"
    >
) {
  const {
    documentSearch,
    documentSource,
    filteredDocuments,
    handleFileChange,
    handleSelectExistingDocument,
    loadingDocuments,
    resetMapper,
    selectedDocumentId,
    selectedFile,
    setDocumentSearch,
    setDocumentSource,
    setError,
    setPdfUrl,
    setSelectedDocumentId,
    setSelectedDocumentName,
    setSelectedDocumentPath,
    setSelectedFile,
    t,
  } = props;
  return (
    <>
      <div className="form-section document-form-section">
        <label className="form-label">
          <Upload size={16} />
          <span>{t("consent.create.step2.uploadDocument")}</span>
        </label>

        <div className="document-source-selection">
          <button
            type="button"
            className={`source-toggle-btn ${documentSource === "new" ? "active" : ""}`}
            onClick={() => {
              setDocumentSource("new");
              setSelectedDocumentId(null);
              setSelectedDocumentPath(null);
              setSelectedDocumentName("");
              setSelectedFile(null);
              setPdfUrl(null);
              resetMapper();
              setError(null);
            }}
          >
            <Upload size={16} />
            <span>{t("consent.create.step2.uploadNew")}</span>
          </button>
          <button
            type="button"
            className={`source-toggle-btn ${documentSource === "existing" ? "active" : ""}`}
            onClick={() => {
              setDocumentSource("existing");
              setSelectedFile(null);
              setSelectedDocumentName("");
              setPdfUrl(null);
              resetMapper();
              setError(null);
            }}
          >
            <History size={16} />
            <span>{t("consent.create.step2.useExisting")}</span>
          </button>
        </div>

        {documentSource === "existing" && (
          <div className="existing-documents-section">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder={t("consent.create.step2.searchDocuments")}
                value={documentSearch}
                onChange={(e) => setDocumentSearch(e.target.value)}
                className="search-input"
              />
            </div>
            {loadingDocuments ? (
              <div className="loading-state">
                {t("consent.create.step2.loadingDocuments")}
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="empty-state">
                {documentSearch
                  ? t("consent.create.step2.noDocumentsMatch")
                  : t("consent.create.step2.noDocumentsFound")}
              </div>
            ) : (
              <div className="existing-documents-list">
                {filteredDocuments.map((doc) => {
                  const isSelected = selectedDocumentId === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className={`existing-document-item ${isSelected ? "selected" : ""}`}
                      onClick={() => handleSelectExistingDocument(doc)}
                    >
                      <div className="document-item-icon">
                        <FileText size={20} />
                      </div>
                      <div className="document-item-info">
                        <div className="document-item-name">{doc.fileName}</div>
                        <div className="document-item-date">
                          <Clock size={12} />
                          <span>
                            {new Date(doc.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      {isSelected && (
                        <div className="selected-indicator">
                          <FileCheck size={20} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {documentSource === "new" && (
          <div className="file-upload-area">
            <input
              type="file"
              id="template-document-upload"
              accept=".pdf"
              onChange={handleFileChange}
              className="file-input"
            />
            <label
              htmlFor="template-document-upload"
              className="file-upload-label"
            >
              <Upload size={24} />
              <div className="upload-text">
                <span className="primary-text">
                  {selectedFile
                    ? selectedFile.name
                    : t("consent.create.step2.clickToUpload")}
                </span>
                <span className="secondary-text">
                  {selectedFile
                    ? t("consent.create.step2.clickToReplace")
                    : t("consent.create.step2.pdfOnly")}
                </span>
              </div>
            </label>
          </div>
        )}
      </div>
    </>
  );
}
