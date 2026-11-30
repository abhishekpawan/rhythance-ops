import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import {
  convertObjectToCamelCase,
  parseAutofillFields,
  type NormalizedConsentAutofillField,
} from "../services/consent.helpers.js";

export const createTemplate = async (req: Request, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const {
      templateName,
      templateDescription,
      fileName,
      filePath,
      fieldMappings,
      isActive,
    } = req.body;

    if (
      !templateName ||
      typeof templateName !== "string" ||
      templateName.trim().length < 2
    ) {
      return res.status(400).json({
        error: "Template name must be at least 2 characters",
      });
    }

    if (
      !fileName ||
      typeof fileName !== "string" ||
      !filePath ||
      typeof filePath !== "string"
    ) {
      return res
        .status(400)
        .json({ error: "Template document file name and path are required" });
    }

    if (!fileName.toLowerCase().endsWith(".pdf")) {
      return res
        .status(400)
        .json({ error: "Consent templates support PDF documents only" });
    }

    let parsedFieldMappings: NormalizedConsentAutofillField[];
    try {
      parsedFieldMappings = parseAutofillFields(fieldMappings);
    } catch (error) {
      return res.status(400).json({
        error:
          error instanceof Error
            ? error.message
            : "Invalid template field setup",
      });
    }

    const { data: createdTemplate, error: insertError } = await supabase
      .from("consent_document_templates")
      .insert({
        template_name: templateName.trim(),
        template_description:
          typeof templateDescription === "string" &&
          templateDescription.trim().length > 0
            ? templateDescription.trim()
            : null,
        file_name: fileName,
        file_path: filePath,
        field_mappings: parsedFieldMappings,
        is_active: isActive === false ? false : true,
        created_by: req.user.id,
      })
      .select()
      .single();

    if (insertError || !createdTemplate) {
      console.error("Error creating consent template:", insertError);
      return res
        .status(500)
        .json({ error: "Failed to create consent template" });
    }

    return res.status(201).json({
      success: true,
      message: "Consent template created successfully",
      template: convertObjectToCamelCase(createdTemplate),
    });
  } catch (error) {
    console.error("Unexpected error creating consent template:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
