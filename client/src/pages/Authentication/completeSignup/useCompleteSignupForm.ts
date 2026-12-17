import { useForm } from "react-hook-form";
import {
  CompleteSignupFormData,
  completeSignupSchema,
} from "../completeSignupSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useState, useEffect } from "react";
import { isValidPhoneNumber } from "../../../utils/validation";
import type { useCompleteSignupState } from "./useCompleteSignupState";

export function useCompleteSignupForm(
  ctx: ReturnType<typeof useCompleteSignupState>
) {
  const { phoneValue, selectedCountry } = ctx;
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CompleteSignupFormData>({
    resolver: zodResolver(completeSignupSchema),
    mode: "onChange",
    defaultValues: {
      password: "",
      confirmPassword: "",
      phoneNumber: "",
    },
  });

  // Phone validation helper
  const isValidPhoneForCountry = useCallback(
    (phone: string): boolean =>
      phone ? isValidPhoneNumber(phone, selectedCountry) : false,
    [selectedCountry]
  );

  // Debounce utility
  const useDebounce = (value: string, delay: number) => {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
      const handler = setTimeout(() => setDebouncedValue(value), delay);
      return () => clearTimeout(handler);
    }, [value, delay]);

    return debouncedValue;
  };

  const debouncedPhone = useDebounce(phoneValue || "", 500);

  return {
    register,
    handleSubmit,
    setValue,
    errors,
    isValidPhoneForCountry,
    useDebounce,
    debouncedPhone,
  };
}
