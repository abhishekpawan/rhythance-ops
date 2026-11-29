import {
  createProvinceOptions,
  createCurrencyOptions,
  createInvoiceLanguageOptions,
  createPaymentMethodOptions,
  createPaymentTermsOptions,
  createPayCycleOptions,
} from "./clientFormOptions";

export function createClientStaticOptions() {
  // Create static dropdown options
  const provinceOptions = createProvinceOptions();
  const currencyOptions = createCurrencyOptions();
  const invoiceLanguageOptions = createInvoiceLanguageOptions();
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
