import { useFormContext } from "react-hook-form";
import { CompensationFormData } from "../profileSchemas";
import { useAuth } from "../../../contexts/AuthContext";
import { useLanguage } from "../../../contexts/language/language-provider";
import { useFeatureFlag } from "../../../contexts/FeatureFlagsContext";
import {
  profileUsesCashDeductionField,
  isHybridPaymentMethod,
} from "../../../lib/hybridPayrollSplit";
import { useEffect } from "react";
import type { CompensationFormProps } from "./compensationTypes";

export function useCompensationState(props: CompensationFormProps) {
  const { allFields } = props;
  const { register, watch, formState, trigger, setValue } =
    useFormContext<CompensationFormData>();
  const { errors: allErrors } = formState;
  const { isJobSeeker } = useAuth();
  const { t } = useLanguage();
  // Some portals hide the pay rate (and bill rate) from this step; they default to 0.
  const hidePayRate = useFeatureFlag("hide_jobseeker_pay_rate", false);
  // Light profile rules (jobseeker_profile_godspeed_rules): fewer required markers
  const lightRules = useFeatureFlag("jobseeker_profile_godspeed_rules", false);

  // Watch payment method to conditionally show cash deduction field
  const paymentMethod = watch("paymentMethod");
  const showCashDeduction = profileUsesCashDeductionField(paymentMethod);
  const showSinHoursCap = isHybridPaymentMethod(paymentMethod);

  useEffect(() => {
    if (paymentMethod && !showCashDeduction) {
      setValue("cashDeduction", "0");
    }
  }, [paymentMethod, showCashDeduction, setValue]);

  useEffect(() => {
    if (paymentMethod && !showSinHoursCap) {
      setValue("sinPayrollHoursCap", "");
    }
  }, [paymentMethod, showSinHoursCap, setValue]);

  // Ensure hidden billRate field defaults to "0" if empty
  const billRate = watch("billRate");
  useEffect(() => {
    if (!billRate || billRate.trim() === "") {
      setValue("billRate", "0");
    }
  }, [billRate, setValue]);

  // When the pay rate is hidden, make sure it still defaults to "0" if empty
  const payRate = watch("payRate");
  useEffect(() => {
    if (hidePayRate && (!payRate || payRate.trim() === "")) {
      setValue("payRate", "0");
    }
  }, [hidePayRate, payRate, setValue]);

  return {
    allFields,
    register,
    watch,
    formState,
    trigger,
    setValue,
    allErrors,
    isJobSeeker,
    t,
    hidePayRate,
    lightRules,
    paymentMethod,
    showCashDeduction,
    showSinHoursCap,
    billRate,
    payRate,
  };
}
