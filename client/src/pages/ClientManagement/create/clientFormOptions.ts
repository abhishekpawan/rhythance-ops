import type { DropdownOption } from "../../../components/CustomDropdown";
import type { FormT } from "./translateFormMessage";
import {
  PAYMENT_METHODS,
  PAYMENT_TERMS,
  PAY_CYCLES,
  CANADIAN_PROVINCES,
} from "../../../constants/formOptions";

// Helper to convert dropdown API data to DropdownOption[]
export const toDropdownOptions = (
  items: { name: string }[]
): DropdownOption[] =>
  items.map((item) => ({
    id: item.name,
    label: item.name,
    value: item.name,
  }));

// Helper function to convert provinces to dropdown options
export const createProvinceOptions = (): DropdownOption[] => {
  return CANADIAN_PROVINCES.map((province) => ({
    id: province.code,
    label: `${province.name} (${province.code})`,
    value: province.code,
  }));
};

// Helper function to create currency options
export const createCurrencyOptions = (): DropdownOption[] => {
  return [
    { id: "CAD", label: "CAD", value: "CAD" },
    { id: "USD", label: "USD", value: "USD" },
  ];
};

// Helper function to create invoice language options (the value goes to the server in English; only the label is translated)
export const createInvoiceLanguageOptions = (t: FormT): DropdownOption[] => {
  return [
    {
      id: "English",
      label: t("clientForm.options.english"),
      value: "English",
    },
    { id: "French", label: t("clientForm.options.french"), value: "French" },
  ];
};

// Helper function to convert payment methods to dropdown options
export const createPaymentMethodOptions = (): DropdownOption[] => {
  return PAYMENT_METHODS.map((method) => ({
    id: method,
    label: method,
    value: method,
  }));
};

// Helper function to convert payment terms to dropdown options
export const createPaymentTermsOptions = (): DropdownOption[] => {
  return PAYMENT_TERMS.map((term) => ({
    id: term,
    label: term,
    value: term,
  }));
};

// Helper function to convert pay cycles to dropdown options
export const createPayCycleOptions = (): DropdownOption[] => {
  return PAY_CYCLES.map((cycle) => ({
    id: cycle,
    label: cycle,
    value: cycle,
  }));
};
