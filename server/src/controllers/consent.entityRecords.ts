import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import {
  entityRecordsAccess,
  withoutSigningSecrets,
} from "../routes/consentEntityAccess.js";
import { containsTextOr } from "../services/consent.filters.js";
import { containsText, queryText } from "../services/client.filters.js";
import { readPaging } from "../services/client.paging.js";

export const listEntityRecords = async (req: Request, res: Response) => {
  try {
    const { consentableId } = req.params;
    const { consentableType = "jobseeker_profile" } = req.query;
    // A text that is not text (sent twice) counts as empty, and a page or size that is not a whole number of 1 or more
    // is the default (R-7b step 2, inbox 106)
    const search = queryText(req.query.search);
    const statusFilter = queryText(req.query.statusFilter);
    const { page, limit, offset } = readPaging(req.query);
    const access = await entityRecordsAccess(
      supabase,
      req.user,
      consentableId,
      consentableType
    );
    if (access === "denied")
      return res.status(403).json({ success: false, message: "Access denied" });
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
      // The text is looked for in the name signed and in the file name of the document. The document is a joined table,
      // where a filter inside `or(...)` is not valid, so the documents of this person whose file name has the text are
      // found first, in a second query (R-7b step 2, inbox 106 a).
      const { data: ofThisPerson, error: ofThisPersonError } = await supabase
        .from("consent_records")
        .select("document_id")
        .eq("consentable_id", consentableId)
        .eq("consentable_type", consentableType);
      if (ofThisPersonError) {
        console.error("Error fetching consent records:", ofThisPersonError);
        return res.status(500).json({
          success: false,
          message: "Failed to fetch consent records",
          error: ofThisPersonError.message,
        });
      }
      const documentIds = [
        ...new Set((ofThisPerson || []).map((r) => r.document_id as string)),
      ];
      let matchingDocumentIds: string[] = [];
      if (documentIds.length > 0) {
        const { data: documents, error: documentsError } = await containsText(
          supabase.from("consent_documents").select("id").in("id", documentIds),
          "file_name",
          search
        );
        if (documentsError) {
          console.error("Error fetching consent documents:", documentsError);
          return res.status(500).json({
            success: false,
            message: "Failed to fetch consent records",
            error: documentsError.message,
          });
        }
        matchingDocumentIds = (documents || []).map((d) => d.id as string);
      }
      query = containsTextOr(
        query,
        ["consented_name"],
        search,
        matchingDocumentIds.length > 0
          ? [`document_id.in.(${matchingDocumentIds.join(",")})`]
          : []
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
      .range(offset, offset + limit - 1);

    if (error) {
      console.error("Error fetching consent records:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch consent records",
        error: error.message,
      });
    }

    const totalPages = Math.ceil((totalCount || 0) / limit);
    res.json({
      success: true,
      records:
        access === "own" ? withoutSigningSecrets(records || []) : records || [],
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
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
