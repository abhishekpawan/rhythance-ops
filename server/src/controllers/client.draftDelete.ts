import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";

export const deleteClientDraft = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { id } = req.params;

    // Make sure the draft exists (drafts are shared: whoever may delete one may delete any)
    const { data: draft, error: checkError } = await supabase
      .from("client_drafts")
      .select("id, company_name")
      .eq("id", id)
      .maybeSingle();

    if (checkError) {
      console.error("Error checking draft:", checkError);
      return res.status(500).json({ error: "Failed to check draft status" });
    }

    if (!draft) {
      return res.status(404).json({ error: "Draft not found" });
    }

    // Store draft data for activity logging
    res.locals.deletedDraft = draft;

    // Delete the draft
    const { error: deleteError } = await supabase
      .from("client_drafts")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("Error deleting draft:", deleteError);
      return res.status(500).json({ error: "Failed to delete draft" });
    }

    return res.status(200).json({
      success: true,
      message: "Draft deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Unexpected error deleting draft:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
