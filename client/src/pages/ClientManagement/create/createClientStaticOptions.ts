import {
  createProvinceOptions,
  createCurrencyOptions,
  createInvoiceLanguageOptions,
  createPaymentMethodOptions,
  createPaymentTermsOptions,
  createPayCycleOptions,
} from "./clientFormOptions";
import type { FormT } from "./translateFormMessage";

export function createClientStaticOptions(t: FormT) {
  // Create static dropdown options
  const provinceOptions = createProvinceOptions();
  const currencyOptions = createCurrencyOptions();
  const invoiceLanguageOptions = createInvoiceLanguageOptions(t);
  const paymentMethodOptions = createPaymentMethodOptions();
  const paymentTermsOptions = createPaymentTermsOptions();
  const payCycleOptions = createPayCycleOptions();

  return {
    provinceOptions,
    currencyOptions,
    invoiceLanguageOptions,
    paymentMethodOptions,
    paymentTermsOptions,
    payCycleOptions,
  };
}
