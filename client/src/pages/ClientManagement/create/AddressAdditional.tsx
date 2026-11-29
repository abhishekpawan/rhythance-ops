import { useLanguage } from "../../../contexts/language/language-provider";
import { AddressBlock } from "./AddressBlock";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

export function AddressAdditional(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof createClientStaticOptions>, "provinceOptions">
) {
  const { t } = useLanguage();
  return (
    <AddressBlock
      {...props}
      n={3}
      heading={t("clientForm.sections.additionalAddress")}
    />
  );
}
