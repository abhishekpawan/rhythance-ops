import { useFormContext } from "react-hook-form";
import { AddressQualificationsFormData } from "../profileSchemas";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useFeatureFlag } from "../../../contexts/FeatureFlagsContext";
import type { AddressQualificationsFormProps } from "./addressQualTypes";

export function useAddressQualState(props: AddressQualificationsFormProps) {
  const { currentStep, allFields } = props;
  const { register, formState } =
    useFormContext<AddressQualificationsFormData>();
  const { errors: allErrors } = formState;
  const { t } = useLanguage();
  // Light profile rules: address and qualification fields are optional
  const lightRules = useFeatureFlag("jobseeker_profile_godspeed_rules", false);

  return {
    currentStep,
    allFields,
    register,
    formState,
    allErrors,
    t,
    lightRules,
  };
}
