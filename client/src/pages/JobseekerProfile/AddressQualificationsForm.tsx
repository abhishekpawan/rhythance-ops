import type { AddressQualificationsFormProps } from "./addressqual/addressQualTypes";
import { useAddressQualState } from "./addressqual/useAddressQualState";
import { createAddressQualHelpers } from "./addressqual/createAddressQualHelpers";
import { AddressStep } from "./addressqual/AddressStep";
import { QualificationsStep } from "./addressqual/QualificationsStep";

export function AddressQualificationsForm(
  props: AddressQualificationsFormProps
) {
  const r_useAddressQualState = useAddressQualState(props);
  const r_createAddressQualHelpers = createAddressQualHelpers({
    ...r_useAddressQualState,
  });
  const view1 = { ...r_useAddressQualState, ...r_createAddressQualHelpers };
  const { isAddressStep } = view1;
  const view = view1;

  return (
    <div className="form-step-container">
      {isAddressStep ? (
        // STEP 2: ADDRESS FORM
        <AddressStep {...view} />
      ) : (
        // STEP 3: QUALIFICATIONS FORM
        <QualificationsStep {...view} />
      )}
    </div>
  );
}
