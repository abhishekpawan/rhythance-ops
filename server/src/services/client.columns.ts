import { ClientData, DbClientData } from "../types.js";

/**
 * The client's columns as the create and the update both write them: every field of the form under its column name
 * (the four copy flags false when they are not on). What a write adds besides (the maker, the changer, the draft flag)
 * stays with the write.
 */
export function clientColumns(
  clientData: ClientData
): Omit<
  DbClientData,
  | "id"
  | "created_at"
  | "updated_at"
  | "is_draft"
  | "created_by_user_id"
  | "updated_by_user_id"
> {
  return {
    // Basic Details
    company_name: clientData.companyName,
    billing_name: clientData.billingName,
    short_code: clientData.shortCode
      ? clientData.shortCode.trim().toUpperCase().slice(0, 5)
      : clientData.shortCode,
    list_name: clientData.listName,
    website: clientData.website,
    client_manager: clientData.clientManager,
    sales_person: clientData.salesPerson,
    accounting_person: clientData.accountingPerson,
    accounting_manager: clientData.accountingManager,
    client_rep: clientData.clientRep,
    merge_invoice: clientData.mergeInvoice,
    currency: clientData.currency,
    work_province: clientData.workProvince,
    wsib_code: clientData.wsibCode,

    // Contact Details
    contact_person_name1: clientData.contactPersonName1,
    email_address1: clientData.emailAddress1,
    mobile1: clientData.mobile1,
    contact_person_name2: clientData.contactPersonName2,
    email_address2: clientData.emailAddress2,
    invoice_cc2: clientData.invoiceCC2 || false,
    mobile2: clientData.mobile2,
    contact_person_name3: clientData.contactPersonName3,
    email_address3: clientData.emailAddress3,
    invoice_cc3: clientData.invoiceCC3 || false,
    mobile3: clientData.mobile3,
    dispatch_dept_email: clientData.dispatchDeptEmail,
    invoice_cc_dispatch: clientData.invoiceCCDispatch || false,
    accounts_dept_email: clientData.accountsDeptEmail,
    invoice_cc_accounts: clientData.invoiceCCAccounts || false,
    invoice_language: clientData.invoiceLanguage,

    // Address Details
    street_address1: clientData.streetAddress1,
    city1: clientData.city1,
    province1: clientData.province1,
    postal_code1: clientData.postalCode1,
    street_address2: clientData.streetAddress2,
    city2: clientData.city2,
    province2: clientData.province2,
    postal_code2: clientData.postalCode2,
    street_address3: clientData.streetAddress3,
    city3: clientData.city3,
    province3: clientData.province3,
    postal_code3: clientData.postalCode3,

    // Payment & Billings
    preferred_payment_method: clientData.preferredPaymentMethod,
    terms: clientData.terms,
    pay_cycle: clientData.payCycle,
    credit_limit: clientData.creditLimit,
    notes: clientData.notes,
  };
}
