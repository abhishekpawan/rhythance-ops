import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import {
  convertObjectToCamelCase,
  generateConsentToken,
  parseConsentMode,
  parseAutofillFields,
  type ConsentMode,
  type NormalizedConsentAutofillField,
} from "../services/consent.helpers.js";

export const createRequest = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;
    const {
      fileName: rawFileName,
      filePath: rawFilePath,
      recipientIds,
      recipientType,
      consentMode: rawConsentMode,
      templateId: rawTemplateId,
      autofillFields: rawAutofillFields,
    } = req.body;

    // Validate required fields
    if (!recipientIds || !recipientType) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (!Array.isArray(recipientIds) || recipientIds.length === 0) {
      return res
        .status(400)
        .json({ error: "Recipients must be a non-empty array" });
    }

    if (!["client", "jobseeker_profile"].includes(recipientType)) {
      return res.status(400).json({ error: "Invalid recipient type" });
    }

    let consentMode: ConsentMode;
    try {
      consentMode = parseConsentMode(rawConsentMode);
    } catch (error) {
      return res.status(400).json({
        error: error instanceof Error ? error.message : "Invalid consent mode",
      });
    }

    let fileName = typeof rawFileName === "string" ? rawFileName : "";
    let filePath = typeof rawFilePath === "string" ? rawFilePath : "";
    let templateId: string | null = null;
    let autofillFields: NormalizedConsentAutofillField[] = [];
    if (consentMode === "standard") {
      if (!fileName || !filePath) {
        return res.status(400).json({ error: "Missing required fields" });
      }
    } else {
      if (
        typeof rawTemplateId === "string" &&
        rawTemplateId.trim().length > 0
      ) {
        templateId = rawTemplateId.trim();

        const { data: selectedTemplate, error: templateError } = await supabase
          .from("consent_document_templates")
          .select("id, file_name, file_path, field_mappings, is_active")
          .eq("id", templateId)
          .maybeSingle();

        if (templateError) {
          console.error("Error validating consent template:", templateError);
          return res
            .status(500)
            .json({ error: "Failed to validate consent template" });
        }

        if (!selectedTemplate) {
          return res
            .status(400)
            .json({ error: "Selected consent template was not found" });
        }

        if (!selectedTemplate.is_active) {
          return res
            .status(400)
            .json({ error: "Selected consent template is inactive" });
        }

        fileName = selectedTemplate.file_name;
        filePath = selectedTemplate.file_path;

        try {
          autofillFields = parseAutofillFields(selectedTemplate.field_mappings);
        } catch (error) {
          return res.status(400).json({
            error:
              error instanceof Error
                ? error.message
                : "Invalid template field setup",
          });
        }
      } else {
        if (!fileName || !filePath) {
          return res.status(400).json({
            error: "Auto-fill mode requires a selected template",
          });
        }

        try {
          autofillFields = parseAutofillFields(rawAutofillFields);
        } catch (error) {
          return res.status(400).json({
            error:
              error instanceof Error
                ? error.message
                : "Invalid template field setup",
          });
        }
      }

      if (!fileName.toLowerCase().endsWith(".pdf")) {
        return res.status(400).json({
          error: "Auto-fill mode supports PDF documents only",
        });
      }
    }

    // Create consent document
    const { data: consentDocument, error: docError } = await supabase
      .from("consent_documents")
      .insert({
        file_name: fileName,
        file_path: filePath,
        consent_mode: consentMode,
        autofill_fields: autofillFields,
        template_id: templateId,
        uploaded_by: userId,
        is_active: true,
      })
      .select()
      .single();

    if (docError) {
      console.error("Error creating consent document:", docError);
      return res
        .status(500)
        .json({ error: "Failed to create consent document" });
    }

    // Create consent records for each recipient
    const consentRecords = recipientIds.map((recipientId) => ({
      document_id: consentDocument.id,
      consentable_id: recipientId,
      consentable_type: recipientType,
      status: "pending",
      consent_token: generateConsentToken(),
    }));

    const { data: records, error: recordsError } = await supabase
      .from("consent_records")
      .insert(consentRecords)
      .select();

    if (recordsError) {
      console.error("Error creating consent records:", recordsError);
      // Clean up document if records creation failed
      await supabase
        .from("consent_documents")
        .delete()
        .eq("id", consentDocument.id);
      return res
        .status(500)
        .json({ error: "Failed to create consent records" });
    }

    // Store data for activity logging and email notification
    res.locals.consentDocument = consentDocument;
    res.locals.consentRecords = records;
    res.locals.recipientCount = recipientIds.length;

    return res.status(201).json({
      success: true,
      message: "Consent request created successfully",
      document: convertObjectToCamelCase(consentDocument),
      recordCount: records?.length || 0,
    });
  } catch (error) {
    console.error("Unexpected error creating consent request:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
