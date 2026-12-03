import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import { hasAccessRole } from "../middleware/auth.js";
import { convertObjectToCamelCase } from "../services/consent.helpers.js";
import { anyContainsText, queryText } from "../services/client.filters.js";

export const listTemplates = async (req: Request, res: Response) => {
  try {
    // A text that is not text (sent twice) counts as empty (R-7b step 2, inbox 106)
    const search = queryText(req.query.search);
    const includeInactive = queryText(req.query.includeInactive) || "false";

    let query = supabase
      .from("consent_document_templates")
      .select("*")
      .order("created_at", { ascending: false });

    if (search.trim().length > 0) {
      const searchTerm = search.trim();
      query = anyContainsText(
        query,
        ["template_name", "template_description", "file_name"],
        searchTerm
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
