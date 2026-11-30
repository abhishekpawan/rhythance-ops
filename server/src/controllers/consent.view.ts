import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";

export const viewConsent = async (req: Request, res: Response) => {
  try {
    const { token } = req.query as { token?: string };

    if (!token) {
      return res.status(400).json({ error: "Consent token is required" });
    }

    // Find the consent record by token
    const { data: record, error: recordError } = await supabase
      .from("consent_records")
      .select(
        `
        *,
        consent_documents!inner(
          id,
          file_name,
          file_path,
          consent_mode,
          autofill_fields,
          template_id,
          version,
          created_at,
          is_active
        )
      `
      )
      .eq("consent_token", token)
      .single();

    if (recordError || !record) {
      return res
        .status(404)
        .json({ error: "Invalid or expired consent token" });
    }

    // Check if document is still active
    if (!record.consent_documents.is_active) {
      return res
        .status(400)
        .json({ error: "This consent document is no longer active" });
    }

    // Get entity details based on type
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
      } else if (record.consentable_type === "user") {
        const { data: userData } = await supabase.auth.admin.getUserById(
          record.consentable_id
        );
        if (userData?.user) {
          entityName =
            ((userData.user.user_metadata as Record<string, unknown>)
              ?.name as string) || "Unknown";
          entityEmail = userData.user.email || "";
        }
      }
    } catch (error) {
      console.error("Error fetching entity details:", error);
    }

    const shouldUseFilledDocument =
      record.status === "completed" && !!record.filled_document_file_path;
    const viewFilePath = shouldUseFilledDocument
      ? record.filled_document_file_path
      : record.consent_documents.file_path;
    const viewFileName = shouldUseFilledDocument
      ? record.filled_document_file_name || record.consent_documents.file_name
      : record.consent_documents.file_name;

    return res.status(200).json({
      success: true,
      data: {
        recordId: record.id,
        status: record.status,
        completedAt: record.completed_at,
        consentedName: record.consented_name,
        document: {
          id: record.consent_documents.id,
          fileName: viewFileName,
          filePath: viewFilePath,
          templateFilePath: record.consent_documents.file_path,
          filledFilePath: record.filled_document_file_path,
          consentMode: record.consent_documents.consent_mode,
          autofillFields: record.consent_documents.autofill_fields,
          templateId: record.consent_documents.template_id,
          version: record.consent_documents.version,
          createdAt: record.consent_documents.created_at,
        },
        entity: {
          name: entityName,
          email: entityEmail,
          type: record.consentable_type,
        },
      },
    });
  } catch (error) {
    console.error("Unexpected error viewing consent:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
