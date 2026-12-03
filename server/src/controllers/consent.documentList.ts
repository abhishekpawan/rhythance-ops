import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import {
  applyConsentDocumentFilters,
  containsTextOr,
} from "../services/consent.filters.js";
import { queryText } from "../services/client.filters.js";
import { readPaging } from "../services/client.paging.js";
import { listAllUsers } from "../services/authUsers.js";
import { convertObjectToCamelCase } from "../services/consent.helpers.js";

/** A document row without the records the recipient type filter joined to it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the row's type is not known when the columns are chosen at run time
const withoutJoinedRecords = (row: any) => {
  const doc = { ...row };
  delete doc.consent_records;
  return doc;
};

export const listDocuments = async (req: Request, res: Response) => {
  try {
    // Extract pagination and filter parameters from query. A text that is not text (sent twice) counts as empty, and a
    // page or size that is not a whole number of 1 or more is the default (R-7b step 2, inbox 106).
    const text = (name: string) => queryText(req.query[name]);
    const search = text("search");
    const fileNameFilter = text("fileNameFilter");
    const uploaderFilter = text("uploaderFilter");
    const statusFilter = text("statusFilter");
    const recipientTypeFilter = text("recipientTypeFilter");
    const dateFilter = text("dateFilter");

    const { page: pageNum, limit: limitNum, offset } = readPaging(req.query);

    // The recipient type filter is applied in the database, before the page is cut (inbox 105, 43): a document counts
    // when one of its records is for that type (inner join; the joined rows are dropped from the answer).
    const typeFilter = recipientTypeFilter.trim();
    const documentColumns = typeFilter
      ? "*, consent_records!inner(consentable_type)"
      : "*";

    // Build the base query
    let baseQuery = supabase
      .from("consent_documents")
      .select(documentColumns)
      .eq("is_jobseeker_onboarding", false);

    // Handle search for uploader emails/names separately since we can't JOIN with auth.users
    let uploaderUserIds: string[] = [];
    if (search && search.trim().length > 0) {
      try {
        // Search for users whose email or name contains the search term
        const { data: matchingUsers, error: userSearchError } =
          await listAllUsers(supabase);

        if (!userSearchError && matchingUsers?.users) {
          const searchTerm = search.trim().toLowerCase();
          uploaderUserIds = matchingUsers.users
            .filter((user) => {
              const email = user.email?.toLowerCase() || "";
              const name = user.user_metadata?.name?.toLowerCase() || "";
              const fullName =
                user.user_metadata?.full_name?.toLowerCase() || "";

              return (
                email.includes(searchTerm) ||
                name.includes(searchTerm) ||
                fullName.includes(searchTerm)
              );
            })
            .map((user) => user.id);
        }
      } catch (error) {
        console.error("Error searching users:", error);
        // Continue with document search even if user search fails
      }
    }

    // Apply other filters (except recipientTypeFilter and search which we handle separately)
    baseQuery = applyConsentDocumentFilters(baseQuery, {
      search: uploaderUserIds.length > 0 ? "" : search, // Don't apply search in filter if we're handling uploader search
      fileNameFilter,
      uploaderFilter,
      statusFilter,
      recipientTypeFilter: "", // Don't apply this filter at DB level
      dateFilter,
    });

    if (typeFilter) {
      baseQuery = baseQuery
        .eq("consent_records.consentable_type", typeFilter)
        .limit(1, { foreignTable: "consent_records" });
    }

    // If we found matching uploaders, add them to the query
    if (uploaderUserIds.length > 0 && search && search.trim().length > 0) {
      // Combine document field search with uploader search
      baseQuery = containsTextOr(
        baseQuery,
        ["file_name", "file_path"],
        search.trim(),
        [`uploaded_by.in.(${uploaderUserIds.join(",")})`]
      );
    } else if (uploaderUserIds.length > 0) {
      // Only uploader search (no document field search)
      baseQuery = baseQuery.in("uploaded_by", uploaderUserIds);
    }

    // Get total count (unfiltered; the shared onboarding document is not listed, so it is not counted either)
    const { count: totalCount, error: countError } = await supabase
      .from("consent_documents")
      .select("*", { count: "exact", head: true })
      .eq("is_jobseeker_onboarding", false);

    if (countError) {
      console.error("Error getting total count:", countError);
      return res
        .status(500)
        .json({ error: "Failed to get total count of consent documents" });
    }

    // Get filtered count
    // (it leaves out the shared onboarding document like the list does, or the page count would reach for rows the list never shows)
    let filteredCountQuery = supabase
      .from("consent_documents")
      .select(documentColumns, { count: "exact", head: true })
      .eq("is_jobseeker_onboarding", false);

    filteredCountQuery = applyConsentDocumentFilters(filteredCountQuery, {
      search: uploaderUserIds.length > 0 ? "" : search, // Don't apply search in filter if we're handling uploader search
      fileNameFilter,
      uploaderFilter,
      statusFilter,
      recipientTypeFilter: "", // Don't apply this filter at DB level
      dateFilter,
    });

    if (typeFilter) {
      filteredCountQuery = filteredCountQuery.eq(
        "consent_records.consentable_type",
        typeFilter
      );
    }

    // Apply the same uploader search logic to filtered count query
    if (uploaderUserIds.length > 0 && search && search.trim().length > 0) {
      filteredCountQuery = containsTextOr(
        filteredCountQuery,
        ["file_name", "file_path"],
        search.trim(),
        [`uploaded_by.in.(${uploaderUserIds.join(",")})`]
      );
    } else if (uploaderUserIds.length > 0) {
      filteredCountQuery = filteredCountQuery.in(
        "uploaded_by",
        uploaderUserIds
      );
    }

    const { count: filteredCount, error: filteredCountError } =
      await filteredCountQuery;

    if (filteredCountError) {
      console.error("Error getting filtered count:", filteredCountError);
      return res
        .status(500)
        .json({ error: "Failed to get filtered count of consent documents" });
    }

    // Apply pagination and execute main query
    const { data: documents, error } = await baseQuery
      .range(offset, offset + limitNum - 1)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching consent documents:", error);
      return res
        .status(500)
        .json({ error: "Failed to fetch consent documents" });
    }

    if (!documents || documents.length === 0) {
      return res.json({
        documents: [],
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount || 0,
          totalFiltered: filteredCount || 0,
          totalPages: Math.ceil((filteredCount || 0) / limitNum),
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    }

    // Get uploader details and process recipient type for each document
    const documentsWithUploaders = await Promise.all(
      documents.map(async (row) => {
        const doc = withoutJoinedRecords(row);
        let uploaderName = "Unknown";
        let uploaderEmail = "";
        let consentTemplate: { id: string; template_name: string } | null =
          null;

        try {
          const { data: user } = await supabase.auth.admin.getUserById(
            doc.uploaded_by
          );
          if (user?.user) {
            uploaderEmail = user.user.email || "";
            uploaderName =
              user.user.user_metadata?.name ||
              user.user.user_metadata?.full_name ||
              uploaderEmail.split("@")[0];
          }
        } catch (error) {
          console.error("Error fetching uploader details:", error);
        }

        if (doc.template_id) {
          const { data: templateData, error: templateError } = await supabase
            .from("consent_document_templates")
            .select("id, template_name")
            .eq("id", doc.template_id)
            .maybeSingle();

          if (templateError) {
            console.error(
              "Error fetching consent template summary:",
              templateError
            );
          } else if (templateData) {
            consentTemplate = templateData;
          }
        }

        // Get recipient statistics and type for this document
        const { data: recipientStats, error: statsError } = await supabase
          .from("consent_records")
          .select("status, consentable_type")
          .eq("document_id", doc.id);

        let totalRecipients = 0;
        let completedRecipients = 0;
        let recipientType = null;

        if (!statsError && recipientStats && recipientStats.length > 0) {
          totalRecipients = recipientStats.length;
          completedRecipients = recipientStats.filter(
            (record) => record.status === "completed"
          ).length;
          // Since each document is for one recipient type, just get the first one
          recipientType = recipientStats[0].consentable_type;
        }

        return {
          ...doc,
          recipient_type: recipientType,
          total_recipients: totalRecipients,
          completed_recipients: completedRecipients,
          uploader: {
            id: doc.uploaded_by,
            email: uploaderEmail,
            name: uploaderName,
          },
          consent_template: consentTemplate,
        };
      })
    );

    // Convert snake_case to camelCase for frontend
    const formattedDocuments = documentsWithUploaders.map((doc) =>
      convertObjectToCamelCase(doc)
    );

    const totalPages = Math.ceil((filteredCount || 0) / limitNum);

    return res.status(200).json({
      documents: formattedDocuments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount || 0,
        totalFiltered: filteredCount || 0,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (error) {
    console.error("Unexpected error fetching consent documents:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
