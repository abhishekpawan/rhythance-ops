import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import { applyConsentRecordFilters } from "../services/consent.filters.js";
import { convertObjectToCamelCase } from "../services/consent.helpers.js";

export const listRecords = async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    // Extract pagination and filter parameters from query
    const {
      page = "1",
      limit = "10",
      search = "",
      statusFilter = "",
      typeFilter = "",
      nameFilter = "",
      dateFilter = "",
    } = req.query as {
      page?: string;
      limit?: string;
      search?: string;
      statusFilter?: string;
      typeFilter?: string;
      nameFilter?: string;
      dateFilter?: string;
    };

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // Check if document exists
    const { data: document, error: docError } = await supabase
      .from("consent_documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError || !document) {
      return res.status(404).json({ error: "Consent document not found" });
    }

    let documentWithTemplate: Record<string, unknown> = { ...document };
    if (document.template_id) {
      const { data: templateData, error: templateError } = await supabase
        .from("consent_document_templates")
        .select("id, template_name")
        .eq("id", document.template_id)
        .maybeSingle();

      if (templateError) {
        console.error(
          "Error fetching consent template for document:",
          templateError
        );
      } else if (templateData) {
        documentWithTemplate = {
          ...documentWithTemplate,
          consent_template: templateData,
        };
      }
    }

    // Build the base query
    let baseQuery = supabase
      .from("consent_records")
      .select("*")
      .eq("document_id", documentId);

    // Apply filters
    baseQuery = applyConsentRecordFilters(baseQuery, {
      search,
      statusFilter,
      typeFilter,
      nameFilter,
      dateFilter,
    });

    // Get total count (unfiltered)
    const { count: totalCount, error: countError } = await supabase
      .from("consent_records")
      .select("*", { count: "exact", head: true })
      .eq("document_id", documentId);

    if (countError) {
      console.error("Error getting total count:", countError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of consent records" });
    }

    // Get filtered count
    let filteredCountQuery = supabase
      .from("consent_records")
      .select("*", { count: "exact", head: true })
      .eq("document_id", documentId);

    filteredCountQuery = applyConsentRecordFilters(filteredCountQuery, {
      search,
      statusFilter,
      typeFilter,
      nameFilter,
      dateFilter,
    });

    const { count: filteredCount, error: filteredCountError } =
      await filteredCountQuery;

    if (filteredCountError) {
      console.error("Error getting filtered count:", filteredCountError);
      return res
        .status(500)
        .json({ error: "Failed to get filtered count of consent records" });
    }

    // Apply pagination and execute main query
    const { data: records, error } = await baseQuery
      .range(offset, offset + limitNum - 1)
      .order("sent_at", { ascending: false });

    if (error) {
      console.error("Error fetching consent records:", error);
      return res.status(500).json({ error: "Failed to fetch consent records" });
    }

    // Get entity details for each record
    const recordsWithDetails = await Promise.all(
      (records || []).map(async (record) => {
        let entityName = "Unknown";
        let entityEmail = "";

        try {
          if (record.consentable_type === "client") {
            const { data: client } = await supabase
              .from("clients")
              .select("company_name, email_address1")
              .eq("id", record.consentable_id)
              .single();

            if (client) {
              entityName = client.company_name;
              entityEmail = client.email_address1;
            }
          } else if (record.consentable_type === "jobseeker_profile") {
            const { data: jobseeker } = await supabase
              .from("jobseeker_profiles")
              .select("first_name, last_name, email")
              .eq("id", record.consentable_id)
              .single();

            if (jobseeker) {
              entityName = `${jobseeker.first_name} ${jobseeker.last_name}`;
              entityEmail = jobseeker.email;
            }
          }
        } catch (error) {
          console.error("Error fetching entity details:", error);
        }

        return {
          ...record,
          entityName,
          entityEmail,
        };
      })
    );

    // Calculate pagination metadata
    const totalFiltered = filteredCount || 0;
    const totalPages = Math.ceil(totalFiltered / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    // Convert snake_case to camelCase for frontend
    const formattedRecords = recordsWithDetails.map((record) =>
      convertObjectToCamelCase(record)
    );

    return res.status(200).json({
      document: convertObjectToCamelCase(documentWithTemplate),
      records: formattedRecords,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount || 0,
        totalFiltered,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching consent records:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
