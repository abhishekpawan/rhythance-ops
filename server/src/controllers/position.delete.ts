import { Request, Response } from "express";
import { supabase } from "../services/position.client.js";

export const deletePosition = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if position exists and get position data for logging
    const { data: existingPosition, error: positionCheckError } = await supabase
      .from("positions")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (positionCheckError || !existingPosition) {
      return res.status(404).json({ error: "Position not found" });
    }

    // Store position data for activity logging
    res.locals.deletedPosition = existingPosition;

    // First check if it has a subcategory_group_id
    const { data: posToDelete } = await supabase
      .from("positions")
      .select("subcategory_group_id")
      .eq("id", id)
      .single();
    let deleteError = null;
    if (posToDelete?.subcategory_group_id) {
      const { error: groupError } = await supabase
        .from("positions")
        .delete()
        .eq("subcategory_group_id", posToDelete.subcategory_group_id);
      deleteError = groupError;
    } else {
      const { error: singleError } = await supabase
        .from("positions")
        .delete()
        .eq("id", id);
      deleteError = singleError;
    }

    if (deleteError) {
      console.error("Error deleting position:", deleteError);
      return res.status(500).json({ error: "Failed to delete position" });
    }

    return res.status(200).json({
      success: true,
      message: "Position deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Unexpected error deleting position:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
