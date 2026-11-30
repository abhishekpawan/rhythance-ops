import { FieldType, TemplateFieldDraft } from "./consentTemplateTypes";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { useConsentTemplateData } from "./useConsentTemplateData";

export function createConsentTemplateMapper(
  ctx: ReturnType<typeof useConsentTemplateState> &
    ReturnType<typeof useConsentTemplateData>
) {
  const {
    activeFieldId,
    documentSearch,
    existingDocuments,
    getDefaultFieldLabel,
    getDefaultPreviewValue,
    setActiveFieldId,
    setFields,
    setTemplateError,
    setTemplateLoading,
    setTemplatePageNumber,
    setTemplatePages,
    t,
    templateCanvasRef,
    templatePageNumber,
  } = ctx;
  const filteredDocuments = existingDocuments.filter((doc) => {
    if (!documentSearch) return true;
    return doc.fileName.toLowerCase().includes(documentSearch.toLowerCase());
  });

  const onTemplateLoadSuccess = ({ numPages }: { numPages: number }) => {
    setTemplatePages(numPages);
    setTemplatePageNumber((prev) => Math.max(1, Math.min(prev, numPages)));
    setTemplateLoading(false);
    setTemplateError(null);
  };

  const onTemplateLoadError = (err: Error) => {
    console.error("Error loading template PDF for mapping:", err);
    setTemplateError(t("consent.create.step2.templateMapperError"));
    setTemplateLoading(false);
  };

  const addField = (fieldType: FieldType) => {
    const id = crypto.randomUUID();
    const nextField: TemplateFieldDraft = {
      id,
      fieldType,
      label: getDefaultFieldLabel(fieldType),
      previewValue: getDefaultPreviewValue(fieldType),
      size: 14,
    };

    setFields((prev) => [...prev, nextField]);
    setActiveFieldId(id);
  };

  const removeField = (fieldId: string) => {
    setFields((prev) => prev.filter((field) => field.id !== fieldId));
    if (activeFieldId === fieldId) {
      setActiveFieldId(null);
    }
  };

  const updateField = (
    fieldId: string,
    updates: Partial<TemplateFieldDraft>
  ) => {
    setFields((prev) =>
      prev.map((field) =>
        field.id === fieldId ? { ...field, ...updates } : field
      )
    );
  };

  const handleTemplateCanvasClick = (
    event: React.MouseEvent<HTMLDivElement>
  ) => {
    if (!templateCanvasRef.current || !activeFieldId) return;

    const rect = templateCanvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const xPct = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width)
    );
    const yPct = Math.min(
      1,
      Math.max(0, (event.clientY - rect.top) / rect.height)
    );

    updateField(activeFieldId, {
      page: templatePageNumber,
      xPct,
      yPct,
    });

    setTemplateError(null);
  };

  return {
    filteredDocuments,
    onTemplateLoadSuccess,
    onTemplateLoadError,
    addField,
    removeField,
    updateField,
    handleTemplateCanvasClick,
  };
}
