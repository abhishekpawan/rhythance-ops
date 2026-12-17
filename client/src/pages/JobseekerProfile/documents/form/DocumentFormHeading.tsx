import type { useDocumentFormState } from "./useDocumentFormState";

export function DocumentFormHeading(
  props: Pick<ReturnType<typeof useDocumentFormState>, "t">
) {
  const { t } = props;
  return (
    <>
      <h2>{t("profileCreate.documents.sectionTitle")}</h2>
      <p className="form-description">
        {t("profileCreate.documents.sectionDescription")}
      </p>
    </>
  );
}
