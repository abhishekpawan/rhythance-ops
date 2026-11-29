import { ContactBlock } from "./ContactBlock";
import type { useClientCreateForm } from "./useClientCreateForm";

export function ContactPrimarySecondary(
  props: Pick<ReturnType<typeof useClientCreateForm>, "methods">
) {
  return (
    <>
      <ContactBlock {...props} n={1} heading="Primary Contact" required />
      <ContactBlock {...props} n={2} heading="Secondary Contact" copyFlag />
    </>
  );
}
