import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState, useRef } from "react";
import {
  ExistingDocument,
  ExistingTemplate,
  TemplateFieldDraft,
} from "./consentTemplateTypes";

export function useConsentTemplateState() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { t, language } = useLanguage();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [templateName, setTemplateName] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");

  const [documentSource, setDocumentSource] = useState<"existing" | "new">(
    "existing"
  );
  const [documentSearch, setDocumentSearch] = useState("");
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [existingDocuments, setExistingDocuments] = useState<
    ExistingDocument[]
  >([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [existingTemplates, setExistingTemplates] = useState<
    ExistingTemplate[]
  >([]);
  const [deletingTemplateId, setDeletingTemplateId] = useState<string | null>(
    null
  );
  const [templateToDelete, setTemplateToDelete] =
    useState<ExistingTemplate | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(
    null
  );
  const [selectedDocumentPath, setSelectedDocumentPath] = useState<
    string | null
  >(null);
  const [selectedDocumentName, setSelectedDocumentName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [templatePages, setTemplatePages] = useState<number>(1);
  const [templatePageNumber, setTemplatePageNumber] = useState<number>(1);
  const [templateLoading, setTemplateLoading] = useState<boolean>(true);
  const [templateError, setTemplateError] = useState<string | null>(null);

  const [fields, setFields] = useState<TemplateFieldDraft[]>([]);
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);

  const templateCanvasRef = useRef<HTMLDivElement | null>(null);

  return {
    navigate,
    user,
    isAdmin,
    t,
    language,
    loading,
    setLoading,
    error,
    setError,
    message,
    setMessage,
    templateName,
    setTemplateName,
    templateDescription,
    setTemplateDescription,
    documentSource,
    setDocumentSource,
    documentSearch,
    setDocumentSearch,
    loadingDocuments,
    setLoadingDocuments,
    existingDocuments,
    setExistingDocuments,
    loadingTemplates,
    setLoadingTemplates,
    existingTemplates,
    setExistingTemplates,
    deletingTemplateId,
    setDeletingTemplateId,
    templateToDelete,
    setTemplateToDelete,
    selectedDocumentId,
    setSelectedDocumentId,
    selectedDocumentPath,
    setSelectedDocumentPath,
    selectedDocumentName,
    setSelectedDocumentName,
    selectedFile,
    setSelectedFile,
    pdfUrl,
    setPdfUrl,
    showPdfModal,
    setShowPdfModal,
    templatePages,
    setTemplatePages,
    templatePageNumber,
    setTemplatePageNumber,
    templateLoading,
    setTemplateLoading,
    templateError,
    setTemplateError,
    fields,
    setFields,
    activeFieldId,
    setActiveFieldId,
    templateCanvasRef,
  };
}
