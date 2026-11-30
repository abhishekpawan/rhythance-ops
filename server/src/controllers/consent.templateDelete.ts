import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";

export const deleteTemplate = async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    if (!templateId || templateId.trim().length === 0) {
      return res.status(400).json({ error: "Template ID is required" });
    }

    const { data: existingTemplate, error: fetchError } = await supabase
      .from("consent_document_templates")
      .select("id, template_name")
      .eq("id", templateId.trim())
      .maybeSingle();

    if (fetchError) {
      console.error(
        "Error validating consent template before delete:",
        fetchError
      );
      return res
        .status(500)
        .json({ error: "Failed to validate consent template" });
    }

    if (!existingTemplate) {
      return res.status(404).json({ error: "Consent template not found" });
    }

    const { error: deleteError } = await supabase
      .from("consent_document_templates")
      .delete()
      .eq("id", templateId.trim());

    if (deleteError) {
      console.error("Error deleting consent template:", deleteError);
      return res
        .status(500)
        .json({ error: "Failed to delete consent template" });
    }

    return res.status(200).json({
      success: true,
      message: "Consent template deleted successfully",
      deletedId: templateId.trim(),
    });
  } catch (error) {
    console.error("Unexpected error deleting consent template:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
