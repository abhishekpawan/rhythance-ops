import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import {
  entityRecordsAccess,
  withoutSigningSecrets,
} from "../routes/consentEntityAccess.js";

export const listEntityRecords = async (req: Request, res: Response) => {
  try {
    const { consentableId } = req.params;
    const {
      page = 1,
      limit = 10,
      search = "",
      statusFilter = "",
      consentableType = "jobseeker_profile",
    } = req.query;
    const access = await entityRecordsAccess(
      supabase,
      req.user,
      consentableId,
      consentableType
    );
    if (access === "denied")
      return res.status(403).json({ success: false, message: "Access denied" });
    const offset = (Number(page) - 1) * Number(limit);
    // Build the base query with JOIN to get document details
    let query = supabase
      .from("consent_records")
      .select(
        `
          *,
          consent_documents!inner (
            id,
            file_name,
            file_path,
            consent_mode,
            autofill_fields,
            template_id,
            uploaded_by,
            created_at,
            updated_at,
            version,
            is_active
          )
        `
      )
      .eq("consentable_id", consentableId)
      .eq("consentable_type", consentableType);

    // Apply filters
    if (statusFilter) {
      query = query.eq("status", statusFilter);
    }

    if (search) {
      query = query.or(
        `consent_documents.file_name.ilike.%${search}%,consented_name.ilike.%${search}%`
      );
    }

    // Get total count for pagination
    const { count: totalCount } = await supabase
      .from("consent_records")
      .select("*", { count: "exact", head: true })
      .eq("consentable_id", consentableId)
      .eq("consentable_type", consentableType);

    // Get paginated results
    const { data: records, error } = await query
      .order("sent_at", { ascending: false })
      .range(offset, offset + Number(limit) - 1);

    if (error) {
      console.error("Error fetching consent records:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch consent records",
        error: error.message,
      });
    }

    const totalPages = Math.ceil((totalCount || 0) / Number(limit));
    res.json({
      success: true,
      records:
        access === "own" ? withoutSigningSecrets(records || []) : records || [],
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: totalCount || 0,
        totalPages,
        hasNextPage: Number(page) < totalPages,
        hasPrevPage: Number(page) > 1,
      },
    });
  } catch (error) {
    console.error("Error in consent records endpoint:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
