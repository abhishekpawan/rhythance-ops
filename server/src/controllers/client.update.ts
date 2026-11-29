import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";
import { ClientData } from "../types.js";

export const updateClient = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const { id } = req.params;
    const clientData: ClientData = req.body;

    // Check if client exists
    const { data: existingClient, error: clientCheckError } = await supabase
      .from("clients")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (clientCheckError || !existingClient) {
      return res.status(404).json({ error: "Client not found" });
    }

    // Validate required fields
    const requiredFields = [
      "companyName",
      "billingName",
      "contactPersonName1",
      "emailAddress1",
      "mobile1",
      "streetAddress1",
      "city1",
      "province1",
      "postalCode1",
    ];

    for (const field of requiredFields) {
      if (!clientData[field as keyof ClientData]) {
        return res
          .status(400)
          .json({ error: `Missing required field: ${field}` });
      }
    }

    // Check for duplicate company name (but ignore the current client)
    const { data: duplicateClient, error: duplicateCheckError } = await supabase
      .from("clients")
      .select("id, company_name")
      .eq("company_name", clientData.companyName)
      .neq("id", id)
      .maybeSingle();

    if (duplicateCheckError) {
      console.error(
        "Error checking for duplicate client:",
        duplicateCheckError
      );
      return res
        .status(500)
        .json({ error: "Failed to validate company name uniqueness" });
    }

    // If a different client with the same name exists, return an error
    if (duplicateClient) {
      return res.status(409).json({
        error: "Another client with this company name already exists",
        field: "companyName",
      });
    }

    // Validate shortCode format and length (2-5 characters) if provided
    if (
      clientData.shortCode !== undefined &&
      clientData.shortCode !== null &&
      clientData.shortCode !== ""
    ) {
      // a number, a flag or a list is not a short code (it was a 500: the text functions below need text)
      if (typeof clientData.shortCode !== "string") {
        return res.status(400).json({
          error: "Short code must be text",
          field: "shortCode",
        });
      }
      const trimmedShortCode = clientData.shortCode.trim();
      if (trimmedShortCode.length < 2 || trimmedShortCode.length > 5) {
        return res.status(400).json({
          error: "Short code must be between 2 and 5 characters",
          field: "shortCode",
        });
      }
    }

    // Prepare client data for database update
    const dbClientData = {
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

      // Meta fields
      is_draft: false,
      updated_by_user_id: userId,
      updated_at: new Date().toISOString(),
    };

    // Update client in database
    const { data: updatedClient, error: updateError } = await supabase
      .from("clients")
      .update(dbClientData)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating client:", updateError);
      return res.status(500).json({ error: "Failed to update client" });
    }

    return res.status(200).json({
      success: true,
      message: "Client updated successfully",
      client: convertObjectToCamelCase(updatedClient),
    });
  } catch (error) {
    console.error("Unexpected error updating client:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
