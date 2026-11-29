import { useForm } from "react-hook-form";
import { ClientFormData, clientFormSchema } from "./clientFormSchema";
import { zodResolver } from "@hookform/resolvers/zod";

export function useClientCreateForm() {
  // Initialize form with validation
  const methods = useForm<ClientFormData>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      currency: "CAD",
      mergeInvoice: false,
      invoiceCC2: false,
      invoiceCC3: false,
      invoiceCCDispatch: false,
      invoiceCCAccounts: false,
      invoiceLanguage: "English",
      wsibCode: null,
    },
    mode: "onBlur",
  });

  const { handleSubmit, reset, formState, watch, setValue, getValues } =
    methods;
  const { isDirty } = formState;

  return {
    methods,
    handleSubmit,
    reset,
    formState,
    watch,
    setValue,
    getValues,
    isDirty,
  };
}
