import { useLanguage } from "../../../../contexts/language/language-provider";
import { useFormContext } from "react-hook-form";
import { PositionFormData } from "../../positionCreateSchema";

export function useBasicDetailsForm() {
  const { t } = useLanguage();
  const { control, formState, getValues, register, setValue } =
    useFormContext<PositionFormData>();
  const errors = formState.errors;

  return { t, control, formState, getValues, register, setValue, errors };
}
