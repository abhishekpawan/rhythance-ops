import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";
import { ClientData, DbClientData } from "../types.js";
import { clientColumns } from "../services/client.columns.js";

export const createClient = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const clientData: ClientData = req.body;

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

    // Check if client with same company name already exists
    const { data: existingClient, error: clientCheckError } = await supabase
      .from("clients")
      .select("id, company_name")
      .eq("company_name", clientData.companyName)
      .maybeSingle();

    if (clientCheckError) {
      console.error("Error checking for existing client:", clientCheckError);
      return res
        .status(500)
        .json({ error: "Failed to validate company name uniqueness" });
    }

    // If client already exists, return an error
    if (existingClient) {
      return res.status(409).json({
        error: "A client with this company name already exists",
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

    // Prepare client data for database
    const dbClientData: Omit<DbClientData, "id" | "created_at" | "updated_at"> =
      {
        ...clientColumns(clientData),

        // Meta fields
        is_draft: false,
        created_by_user_id: userId,
        updated_by_user_id: userId,
      };

    // Insert client into database
    const { data: newClient, error: insertError } = await supabase
      .from("clients")
      .insert([dbClientData])
      .select()
      .single();

    if (insertError) {
      console.error("Error creating client:", insertError);
      return res.status(500).json({ error: "Failed to create client" });
    }

    // Store client data for activity logging
    res.locals.newClient = newClient;

    return res.status(201).json({
      success: true,
      message: "Client created successfully",
      client: convertObjectToCamelCase(newClient),
    });
  } catch (error) {
    console.error("Unexpected error creating client:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
