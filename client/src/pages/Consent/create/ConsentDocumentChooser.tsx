import {
  Upload,
  History,
  Search,
  FileText,
  Clock,
  FileCheck,
} from "lucide-react";
import type { useConsentCreateState } from "./useConsentCreateState";
import type { useConsentDocumentsData } from "./useConsentDocumentsData";
import type { createConsentFileHandlers } from "./createConsentFileHandlers";

export function ConsentDocumentChooser(
  props: Pick<
    ReturnType<typeof useConsentCreateState>,
    | "consentMode"
    | "documentSource"
    | "setDocumentSource"
    | "setStep2Data"
    | "setStandardPdfUrl"
    | "setError"
    | "t"
    | "documentSearch"
    | "setDocumentSearch"
    | "loadingDocuments"
    | "step2Data"
    | "templateSearch"
    | "setTemplateSearch"
    | "loadingTemplates"
    | "selectedTemplateId"
  > &
    Pick<
      ReturnType<typeof useConsentDocumentsData>,
      "filteredDocuments" | "filteredTemplates"
    > &
    Pick<
      ReturnType<typeof createConsentFileHandlers>,
      | "handleSelectExistingDocument"
      | "handleFileChange"
      | "handleSelectTemplate"
    >
) {
  const {
    consentMode,
    documentSearch,
    documentSource,
    filteredDocuments,
    filteredTemplates,
    handleFileChange,
    handleSelectExistingDocument,
    handleSelectTemplate,
    loadingDocuments,
    loadingTemplates,
    selectedTemplateId,
    setDocumentSearch,
    setDocumentSource,
    setError,
    setStandardPdfUrl,
    setStep2Data,
    setTemplateSearch,
    step2Data,
    t,
    templateSearch,
  } = props;
  return (
    <>
      {consentMode === "standard" ? (
        <>
          {/* Document Source Selection */}
          <div className="document-source-selection">
            <button
              type="button"
              className={`source-toggle-btn ${documentSource === "new" ? "active" : ""}`}
              onClick={() => {
                setDocumentSource("new");
                setStep2Data((prev) => ({
                  ...prev,
                  selectedDocumentId: null,
                  selectedDocumentPath: null,
                  file: null,
                  fileName: "",
                }));
                setStandardPdfUrl(null);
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
                setStep2Data((prev) => ({
                  ...prev,
                  file: null,
                  fileName: "",
                }));
                setStandardPdfUrl(null);
                setError(null);
              }}
            >
              <History size={16} />
              <span>{t("consent.create.step2.useExisting")}</span>
            </button>
          </div>

          {/* Existing Documents Selection */}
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
                    const isSelected = step2Data.selectedDocumentId === doc.id;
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
                          <div className="document-item-name">
                            {doc.fileName}
                          </div>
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

          {/* New File Upload */}
          {documentSource === "new" && (
            <div className="file-upload-area">
              <input
                type="file"
                id="document-upload"
                accept=".pdf"
                onChange={handleFileChange}
                className="file-input"
              />
              <label htmlFor="document-upload" className="file-upload-label">
                <Upload size={24} />
                <div className="upload-text">
                  <span className="primary-text">
                    {step2Data.file
                      ? step2Data.file.name
                      : t("consent.create.step2.clickToUpload")}
                  </span>
                  <span className="secondary-text">
                    {step2Data.file
                      ? t("consent.create.step2.clickToReplace")
                      : t("consent.create.step2.pdfOnly")}
                  </span>
                </div>
              </label>
            </div>
          )}
        </>
      ) : (
        <div className="existing-documents-section">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder={t("consent.templates.searchTemplates")}
              value={templateSearch}
              onChange={(e) => setTemplateSearch(e.target.value)}
              className="search-input"
            />
          </div>
          {loadingTemplates ? (
            <div className="loading-state">
              {t("consent.templates.loadingTemplates")}
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="empty-state">
              {t("consent.templates.noTemplatesFound")}
            </div>
          ) : (
            <div className="existing-documents-list">
              {filteredTemplates.map((template) => {
                const isSelected = selectedTemplateId === template.id;
                return (
                  <div
                    key={template.id}
                    className={`existing-document-item ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectTemplate(template)}
                  >
                    <div className="document-item-icon">
                      <FileText size={20} />
                    </div>
                    <div className="document-item-info">
                      <div className="document-item-name">
                        {template.templateName}
                      </div>
                      <div className="document-item-date">
                        <Clock size={12} />
                        <span>{template.fileName}</span>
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
    </>
  );
}
