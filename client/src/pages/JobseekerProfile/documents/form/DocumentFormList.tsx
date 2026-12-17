import { DocumentItem } from "../../DocumentItem";
import type { useDocumentFormState } from "./useDocumentFormState";
import type { createDocumentFormHelpers } from "./createDocumentFormHelpers";

export function DocumentFormList(
  props: Pick<
    ReturnType<typeof useDocumentFormState>,
    | "fields"
    | "control"
    | "register"
    | "setValue"
    | "pdfCache"
    | "loadingPdfs"
    | "isEditMode"
    | "disableSubmit"
    | "requiresWorkPermit"
    | "lightRules"
  > &
    Pick<
      ReturnType<typeof createDocumentFormHelpers>,
      | "handleRemoveDocument"
      | "getDocumentFieldError"
      | "handlePreviewPdf"
      | "handleFileChange"
    >
) {
  const {
    control,
    disableSubmit,
    fields,
    getDocumentFieldError,
    handleFileChange,
    handlePreviewPdf,
    handleRemoveDocument,
    isEditMode,
    lightRules,
    loadingPdfs,
    pdfCache,
    register,
    requiresWorkPermit,
    setValue,
  } = props;
  return (
    <>
      <div className="document-list">
        {/* Render the sub-component for each document */}
        {fields.map((field, index) => (
          <DocumentItem
            key={field.id}
            index={index}
            control={control}
            remove={handleRemoveDocument}
            register={register}
            setValue={setValue}
            getDocumentFieldError={getDocumentFieldError}
            pdfCache={pdfCache}
            onPreviewPdf={handlePreviewPdf}
            isLoading={loadingPdfs}
            onFileChange={(file) => handleFileChange(index, file)}
            isEditMode={isEditMode}
            disableSubmit={disableSubmit}
            requiresWorkPermit={requiresWorkPermit}
            lightRules={lightRules}
          />
        ))}
      </div>
    </>
  );
}
