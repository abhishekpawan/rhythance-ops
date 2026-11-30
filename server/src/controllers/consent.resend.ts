import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";

export const resendRequest = async (req: Request, res: Response) => {
  try {
    const { recordIds } = req.body;

    // Validate required fields
    if (!recordIds || !Array.isArray(recordIds) || recordIds.length === 0) {
      return res
        .status(400)
        .json({ error: "Record IDs must be a non-empty array" });
    }

    // Get the consent records with document details
    const { data: records, error: recordsError } = await supabase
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
      .in("id", recordIds);

    if (recordsError) {
      console.error("Error fetching consent records:", recordsError);
      return res.status(500).json({ error: "Failed to fetch consent records" });
    }

    if (!records || records.length === 0) {
      return res.status(404).json({ error: "No consent records found" });
    }

    // Get entity details for each record for email sending
    const recordsWithDetails = await Promise.all(
      records.map(async (record) => {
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
          document_name: record.consent_documents.file_name,
        };
      })
    );

    // Update sent_at timestamp for the records
    const { error: updateError } = await supabase
      .from("consent_records")
      .update({ sent_at: new Date().toISOString() })
      .in("id", recordIds);

    if (updateError) {
      console.error("Error updating consent records:", updateError);
      return res
        .status(500)
        .json({ error: "Failed to update consent records" });
    }

    // Store data for email notification
    res.locals.consentRecordsWithDetails = recordsWithDetails;

    return res.status(200).json({
      success: true,
      message: `Successfully resent ${records.length} consent emails`,
      resentCount: records.length,
    });
  } catch (error) {
    console.error("Unexpected error resending consent emails:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
