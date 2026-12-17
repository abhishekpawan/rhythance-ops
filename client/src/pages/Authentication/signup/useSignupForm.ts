import { createSignupSchema, SignupFormData } from "../signupSchema";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { useSignupState } from "./useSignupState";

export function useSignupForm(ctx: ReturnType<typeof useSignupState>) {
  const { phoneValue, t } = ctx;
  const signupSchema = createSignupSchema(t);

  // Simplified debounced availability check
  const useDebounce = (value: string, delay: number) => {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
      const handler = setTimeout(() => setDebouncedValue(value), delay);
      return () => clearTimeout(handler);
    }, [value, delay]);

    return debouncedValue;
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError: setFormError,
    clearErrors,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      phoneNumber: "",
      password: "",
      confirmPassword: "",
    },
  });

  const watchedEmail = watch("email") || "";
  const debouncedEmail = useDebounce(watchedEmail, 500);
  const debouncedPhone = useDebounce(phoneValue || "", 500);

  return {
    signupSchema,
    useDebounce,
    register,
    handleSubmit,
    setValue,
    watch,
    setFormError,
    clearErrors,
    errors,
    watchedEmail,
    debouncedEmail,
    debouncedPhone,
  };
}
