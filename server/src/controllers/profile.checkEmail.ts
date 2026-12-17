import { Request, Response } from "express";
import { addressCaller } from "../routes/profileSubmitAccess.js";
import { supabase } from "../services/profile.client.js";

export const checkProfileEmail = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { email } = req.query;

    // Staff who create profiles, or a jobseeker asking about their own address (inbox 161)
    if (!addressCaller(req.user, email)) {
      return res.status(403).json({ error: "Access denied" });
    }

    if (!email || typeof email !== "string") {
      return res.status(400).json({ error: "Email parameter is required" });
    }

    // Check if the email already exists in jobseeker_profiles table
    const { data: existingProfile, error: lookupError } = await supabase
      .from("jobseeker_profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (lookupError) {
      console.error(
        "Error checking email availability in profiles:",
        lookupError
      );
      return res
        .status(500)
        .json({ error: "Failed to check email availability" });
    }

    // If email exists in a profile, return not available with the profile ID
    if (existingProfile) {
      return res.status(200).json({
        available: false,
        email: email,
        existingProfileId: existingProfile.id,
      });
    }

    // If not found in profiles, check in drafts
    const { data: existingDraft, error: draftLookupError } = await supabase
      .from("jobseeker_profile_drafts")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (draftLookupError) {
      console.error(
        "Error checking email availability in drafts:",
        draftLookupError
      );
      return res
        .status(500)
        .json({ error: "Failed to check email availability in drafts" });
    }

    // If email exists in a draft, return not available with the draft ID
    if (existingDraft) {
      return res.status(200).json({
        available: false,
        email: email,
        existingDraftId: existingDraft.id,
      });
    }

    // If email doesn't exist in either profiles or drafts, it's available
    return res.status(200).json({
      available: true,
      email: email,
    });
  } catch (error) {
    console.error("Email check error:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
