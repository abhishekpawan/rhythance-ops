import "../../styles/components/form.css";
import "../../styles/pages/JobseekerProfileStyles.css";
import { DocumentUploadFormProps } from "./documents/documentTypes";

// Main DocumentUploadForm Component
import { useDocumentFormState } from "./documents/form/useDocumentFormState";
import { useDocumentFormInitEffects } from "./documents/form/useDocumentFormInitEffects";
import { createDocumentFormHelpers } from "./documents/form/createDocumentFormHelpers";
import { useDocumentFormMoreEffects } from "./documents/form/useDocumentFormMoreEffects";
import { DocumentFormHeading } from "./documents/form/DocumentFormHeading";
import { DocumentFormMandatoryInfo } from "./documents/form/DocumentFormMandatoryInfo";
import { DocumentFormErrorBanner } from "./documents/form/DocumentFormErrorBanner";
import { DocumentFormLoading } from "./documents/form/DocumentFormLoading";
import { DocumentFormList } from "./documents/form/DocumentFormList";
import { DocumentFormAdd } from "./documents/form/DocumentFormAdd";
import { DocumentFormModal } from "./documents/form/DocumentFormModal";

export function DocumentUploadForm(props: DocumentUploadFormProps) {
  const r_useDocumentFormState = useDocumentFormState(props);
  const r_useDocumentFormInitEffects = useDocumentFormInitEffects({
    ...r_useDocumentFormState,
  });
  const r_createDocumentFormHelpers = createDocumentFormHelpers({
    ...r_useDocumentFormState,
    ...r_useDocumentFormInitEffects,
  });
  const r_useDocumentFormMoreEffects = useDocumentFormMoreEffects({
    ...r_useDocumentFormState,
    ...r_useDocumentFormInitEffects,
    ...r_createDocumentFormHelpers,
  });
  const view1 = {
    ...r_useDocumentFormState,
    ...r_useDocumentFormInitEffects,
    ...r_createDocumentFormHelpers,
    ...r_useDocumentFormMoreEffects,
  };

  const view = view1;

  return (
    <div className="form-step-container">
      <DocumentFormHeading {...view} />

      <DocumentFormMandatoryInfo {...view} />

      <DocumentFormErrorBanner {...view} />

      <DocumentFormLoading {...view} />

      <DocumentFormList {...view} />

      <DocumentFormAdd {...view} />

      <DocumentFormModal {...view} />
    </div>
  );
}
