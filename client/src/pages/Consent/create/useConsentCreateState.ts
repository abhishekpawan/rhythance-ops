import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useState } from "react";
import {
  Step1Data,
  Step2Data,
  Step3Data,
  ExistingDocument,
  ClientOption,
  JobseekerOption,
  ExistingTemplate,
} from "./consentCreateTypes";
import { ConsentMode } from "../../../services/api/consent";

export function useConsentCreateState() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Step 1 state
  const [step1Data, setStep1Data] = useState<Step1Data>({
    recipientType: null,
  });

  // Step 2 state (Document selection)
  const [step2Data, setStep2Data] = useState<Step2Data>({
    fileName: "",
    file: null,
    selectedDocumentId: null,
    selectedDocumentPath: null,
  });

  // Step 3 state (Recipient selection)
  const [step3Data, setStep3Data] = useState<Step3Data>({
    selectedRecipients: [],
  });

  // Document source selection (existing vs new upload)
  const [documentSource, setDocumentSource] = useState<"existing" | "new">(
    "existing"
  );

  // Existing documents state
  const [existingDocuments, setExistingDocuments] = useState<
    ExistingDocument[]
  >([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [documentSearch, setDocumentSearch] = useState("");

  // Recipients selection state
  const [availableRecipients, setAvailableRecipients] = useState<
    (ClientOption | JobseekerOption)[]
  >([]);
  const [loadingRecipients, setLoadingRecipients] = useState(false);
  const [recipientSearch, setRecipientSearch] = useState("");
  const [showRecipientModal, setShowRecipientModal] = useState(false);

  // PDF preview state
  const [standardPdfUrl, setStandardPdfUrl] = useState<string | null>(null);
  const [templatePdfUrl, setTemplatePdfUrl] = useState<string | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [consentMode, setConsentMode] = useState<ConsentMode>("standard");
  const [existingTemplates, setExistingTemplates] = useState<
    ExistingTemplate[]
  >([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templateSearch, setTemplateSearch] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null
  );

  return {
    navigate,
    user,
    t,
    language,
    currentStep,
    setCurrentStep,
    loading,
    setLoading,
    error,
    setError,
    message,
    setMessage,
    step1Data,
    setStep1Data,
    step2Data,
    setStep2Data,
    step3Data,
    setStep3Data,
    documentSource,
    setDocumentSource,
    existingDocuments,
    setExistingDocuments,
    loadingDocuments,
    setLoadingDocuments,
    documentSearch,
    setDocumentSearch,
    availableRecipients,
    setAvailableRecipients,
    loadingRecipients,
    setLoadingRecipients,
    recipientSearch,
    setRecipientSearch,
    showRecipientModal,
    setShowRecipientModal,
    standardPdfUrl,
    setStandardPdfUrl,
    templatePdfUrl,
    setTemplatePdfUrl,
    showPdfModal,
    setShowPdfModal,
    consentMode,
    setConsentMode,
    existingTemplates,
    setExistingTemplates,
    loadingTemplates,
    setLoadingTemplates,
    templateSearch,
    setTemplateSearch,
    selectedTemplateId,
    setSelectedTemplateId,
  };
}
