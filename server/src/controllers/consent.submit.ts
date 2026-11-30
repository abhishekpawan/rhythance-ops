import { Request, Response } from "express";
import { supabase } from "../services/consent.client.js";
import { generateFilledConsentPdf } from "../services/consent.pdf.js";
import {
  parseAutofillFields,
  type NormalizedConsentAutofillField,
} from "../services/consent.helpers.js";

export const submitConsent = async (req: Request, res: Response) => {
  try {
    const { token, consentedName } = req.body;

    if (!token || !consentedName) {
      return res
        .status(400)
        .json({ error: "Token and consented name are required" });
    }

    if (typeof consentedName !== "string" || consentedName.trim().length < 2) {
      return res
        .status(400)
        .json({ error: "Please provide a valid full name" });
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

    // Check if consent already provided
    if (record.status === "completed") {
      return res.status(400).json({
        error: "Consent has already been provided for this document",
        alreadyCompleted: true,
      });
    }

    // Get entity details for activity logging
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

    // Get client IP address with fallbacks
    const getClientIP = (req: Request): string => {
      // Check various headers for real IP (in order of preference)
      const forwarded = req.headers["x-forwarded-for"];
      const realIP = req.headers["x-real-ip"];
      const cfConnectingIP = req.headers["cf-connecting-ip"]; // Cloudflare

      if (forwarded) {
        // x-forwarded-for can contain multiple IPs, get the first one
        const forwardedArray = Array.isArray(forwarded)
          ? forwarded
          : forwarded.split(",");
        return forwardedArray[0].trim();
      }

      if (realIP) {
        return Array.isArray(realIP) ? realIP[0] : realIP;
      }

      if (cfConnectingIP) {
        return Array.isArray(cfConnectingIP)
          ? cfConnectingIP[0]
          : cfConnectingIP;
      }

      // Fallback to Express req.ip (works with trust proxy)
      return req.ip || req.socket.remoteAddress || "unknown";
    };

    const clientIP = getClientIP(req);
    const completedAt = new Date().toISOString();
    let filledDocumentFilePath: string | null = null;
    let filledDocumentFileName: string | null = null;

    if (record.consent_documents.consent_mode === "autofill") {
      let autofillFields: NormalizedConsentAutofillField[];

      try {
        autofillFields = parseAutofillFields(
          record.consent_documents.autofill_fields
        );
      } catch (error) {
        console.error(
          "Invalid template field setup on consent document:",
          error
        );
        return res.status(500).json({
          error:
            "Consent template setup is invalid. Please contact the recruiter.",
        });
      }

      try {
        const generatedPdf = await generateFilledConsentPdf({
          templateFilePath: record.consent_documents.file_path,
          originalFileName: record.consent_documents.file_name,
          recordId: record.id,
          consentedName: consentedName.trim(),
          completedAt,
          autofillFields,
        });

        filledDocumentFilePath = generatedPdf.filePath;
        filledDocumentFileName = generatedPdf.fileName;
      } catch (error) {
        console.error(
          "Failed to generate recipient-specific consent PDF:",
          error
        );
        return res.status(500).json({
          error: "Failed to generate the completed consent document",
        });
      }
    }

    const updatePayload: Record<string, unknown> = {
      status: "completed",
      completed_at: completedAt,
      consented_name: consentedName.trim(),
      ip_address: clientIP,
      filled_document_file_path: filledDocumentFilePath,
      filled_document_file_name: filledDocumentFileName,
    };

    // Update the consent record
    const { data: updatedRecord, error: updateError } = await supabase
      .from("consent_records")
      .update(updatePayload)
      .eq("id", record.id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating consent record:", updateError);
      return res.status(500).json({ error: "Failed to record consent" });
    }

    // If this is a jobseeker onboarding consent, update user_metadata
    if (record.is_jobseeker_onboarding && record.consentable_type === "user") {
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(
          record.consentable_id
        );
        if (userData?.user) {
          const existingMeta = userData.user.user_metadata || {};
          await supabase.auth.admin.updateUserById(record.consentable_id, {
            user_metadata: {
              ...existingMeta,
              employment_agreement_signed: true,
            },
          });
        }
      } catch (metaError) {
        console.error(
          "Error updating employment_agreement_signed in user_metadata:",
          metaError
        );
        // Don't fail the consent submission for this
      }
    }

    // Store data for activity logging
    res.locals.entityData = { name: entityName, email: entityEmail };
    res.locals.recordData = {
      ...record,
      document: record.consent_documents,
    };

    return res.status(200).json({
      success: true,
      message: "Consent recorded successfully",
      data: {
        recordId: updatedRecord.id,
        completedAt: updatedRecord.completed_at,
        consentedName: updatedRecord.consented_name,
        consentMode: record.consent_documents.consent_mode,
        templateId: record.consent_documents.template_id,
        filledDocument: filledDocumentFilePath
          ? {
              filePath: filledDocumentFilePath,
              fileName: filledDocumentFileName,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Unexpected error submitting consent:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
