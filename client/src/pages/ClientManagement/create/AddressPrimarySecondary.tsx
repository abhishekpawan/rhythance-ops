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
  return (
    <>
      <AddressBlock {...props} n={1} heading="Primary Address" required />
      <AddressBlock {...props} n={2} heading="Secondary Address" />
    </>
  );
}
