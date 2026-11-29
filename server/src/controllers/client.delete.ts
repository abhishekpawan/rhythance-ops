import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";

export const deleteClient = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if client exists and get client data for logging
    const { data: existingClient, error: clientCheckError } = await supabase
      .from("clients")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (clientCheckError || !existingClient) {
      return res.status(404).json({ error: "Client not found" });
    }

    // Store client data for activity logging
    res.locals.deletedClient = existingClient;

    // Delete client
    const { error: deleteError } = await supabase
      .from("clients")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("Error deleting client:", deleteError);
      return res.status(500).json({ error: "Failed to delete client" });
    }

    return res.status(200).json({
      success: true,
      message: "Client deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Unexpected error deleting client:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
