import { useLanguage } from "../../../contexts/language/language-provider";
import { AddressBlock } from "./AddressBlock";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

export function AddressPrimarySecondary(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof createClientStaticOptions>, "provinceOptions">
) {
  const { t } = useLanguage();
  return (
    <>
      <AddressBlock
        {...props}
        n={1}
        heading={t("clientForm.sections.primaryAddress")}
        required
      />
      <AddressBlock
        {...props}
        n={2}
        heading={t("clientForm.sections.secondaryAddress")}
      />
    </>
  );
}
