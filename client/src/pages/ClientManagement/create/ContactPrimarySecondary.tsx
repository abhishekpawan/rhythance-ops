import { useLanguage } from "../../../contexts/language/language-provider";
import { ContactBlock } from "./ContactBlock";
import type { useClientCreateForm } from "./useClientCreateForm";

export function ContactPrimarySecondary(
  props: Pick<ReturnType<typeof useClientCreateForm>, "methods">
) {
  const { t } = useLanguage();
  return (
    <>
      <ContactBlock
        {...props}
        n={1}
        heading={t("clientForm.sections.primaryContact")}
        required
      />
      <ContactBlock
        {...props}
        n={2}
        heading={t("clientForm.sections.secondaryContact")}
        copyFlag
      />
    </>
  );
}
