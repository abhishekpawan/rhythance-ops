import { DocumentItemProps } from "./documents/documentTypes";
import { useDocumentItemState } from "./documents/item/useDocumentItemState";
import { useDocumentItemPreviewEffect } from "./documents/item/useDocumentItemPreviewEffect";
import { createDocumentItemHandlers } from "./documents/item/createDocumentItemHandlers";
import { DocumentItemContent } from "./documents/item/DocumentItemContent";
import { DocumentItemPreview } from "./documents/item/DocumentItemPreview";

export function DocumentItem(props: DocumentItemProps) {
  const r_useDocumentItemState = useDocumentItemState(props);
  const r_useDocumentItemPreviewEffect = useDocumentItemPreviewEffect({
    ...r_useDocumentItemState,
  });
  const r_createDocumentItemHandlers = createDocumentItemHandlers({
    ...r_useDocumentItemState,
  });
  const view1 = {
    ...r_useDocumentItemState,
    ...r_useDocumentItemPreviewEffect,
    ...r_createDocumentItemHandlers,
  };
  const { hasAnyError } = view1;
  const view = view1;

  return (
    <div
      className={`document-item${hasAnyError ? " document-item-error" : ""}`}
    >
      <DocumentItemContent {...view} />

      <DocumentItemPreview {...view} />
    </div>
  );
}
