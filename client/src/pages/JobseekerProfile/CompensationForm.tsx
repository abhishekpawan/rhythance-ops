import type { CompensationFormProps } from "./compensation/compensationTypes";
import { useCompensationState } from "./compensation/useCompensationState";
import { createCompensationHelpers } from "./compensation/createCompensationHelpers";
import { useCompensationOvertime } from "./compensation/useCompensationOvertime";
import { CompensationHeading } from "./compensation/CompensationHeading";
import { CompensationRates } from "./compensation/CompensationRates";
import { CompensationPayment } from "./compensation/CompensationPayment";
import { CompensationOvertime } from "./compensation/CompensationOvertime";

export function CompensationForm(props: CompensationFormProps) {
  const r_useCompensationState = useCompensationState(props);
  const r_createCompensationHelpers = createCompensationHelpers({
    ...r_useCompensationState,
  });
  const r_useCompensationOvertime = useCompensationOvertime({
    ...r_useCompensationState,
  });
  const view1 = {
    ...r_useCompensationState,
    ...r_createCompensationHelpers,
    ...r_useCompensationOvertime,
  };

  const view = view1;

  return (
    <div className="form-step-container">
      <CompensationHeading {...view} />
      <CompensationRates {...view} />
      <CompensationPayment {...view} />

      <CompensationOvertime {...view} />
    </div>
  );
}
