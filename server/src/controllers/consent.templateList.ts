import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import { hasAccessRole } from "../middleware/auth.js";
import { convertObjectToCamelCase } from "../services/consent.helpers.js";

export const listTemplates = async (req: Request, res: Response) => {
  try {
    const { search = "", includeInactive = "false" } = req.query as {
      search?: string;
      includeInactive?: string;
    };

    let query = supabase
      .from("consent_document_templates")
      .select("*")
      .order("created_at", { ascending: false });

    if (search.trim().length > 0) {
      const searchTerm = search.trim();
      query = query.or(
        `template_name.ilike.%${searchTerm}%,template_description.ilike.%${searchTerm}%,file_name.ilike.%${searchTerm}%`
      );
    }

    const shouldIncludeInactive =
      includeInactive === "true" && hasAccessRole(req.user, "admin");
    if (!shouldIncludeInactive) {
      query = query.eq("is_active", true);
    }

    const { data: templates, error } = await query;

    if (error) {
      console.error("Error fetching consent templates:", error);
      return res
        .status(500)
        .json({ error: "Failed to fetch consent templates" });
    }

    return res.status(200).json({
      templates: convertObjectToCamelCase(templates || []),
    });
  } catch (error) {
    console.error("Unexpected error fetching consent templates:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
