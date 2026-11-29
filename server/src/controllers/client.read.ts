import { Request, Response } from "express";
import { supabase } from "../services/client.client.js";
import { convertObjectToCamelCase } from "../services/client.case.js";

export const getClientById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get client from the database
    const { data: client, error } = await supabase
      .from("clients")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching client:", error);
      return res.status(404).json({ error: "Client not found" });
    }

    const converted = convertObjectToCamelCase(client);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const lastActivity = converted.lastActivityAt
      ? new Date(converted.lastActivityAt)
      : new Date(converted.createdAt);
    converted.isInactive = lastActivity < thirtyDaysAgo;
    return res.status(200).json(converted);
  } catch (error) {
    console.error("Unexpected error fetching client:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
