import type { Response } from "express";
import { supabase } from "./support.db.js";
import { handleDbError } from "./support.errors.js";
import type { DbSupportTicket } from "../types.js";

/** What `parseTicketPatch` hands over when it accepts a body. */
export interface AcceptedTicketPatch {
  status?: string;
  columns: Record<string, unknown>;
  effortMinutes?: number;
}

/** Does this patch change anything on the stored ticket? (A field that is given but equals the stored value does not.) */
export function patchChangesTicket(
  dbTicket: DbSupportTicket,
  patch: AcceptedTicketPatch
): boolean {
  const stored = dbTicket as unknown as Record<string, unknown>;
  if (patch.status !== undefined && patch.status !== dbTicket.status)
    return true;
  if (Object.entries(patch.columns).some(([k, v]) => stored[k] !== v))
    return true;
  return (
    patch.effortMinutes !== undefined &&
    patch.effortMinutes !== dbTicket.effort_minutes
  );
}

/**
 * Applies an accepted patch to a ticket, the one way for PATCH /tickets/:id and POST /tickets/:id/agent-update:
 * the status through support_change_status when it differs (with the effort), then the plain columns (priority,
 * title, assignee, and the effort when the status did not change). `onStatusChanged` runs right after the status
 * change succeeded (PATCH sends its email there). On a failure the answer is already sent and this returns null.
 */
export async function applyTicketPatch(
  res: Response,
  dbTicket: DbSupportTicket,
  patch: AcceptedTicketPatch,
  actorId: string,
  onStatusChanged?: (ticket: DbSupportTicket, status: string) => void
): Promise<{ ticket: DbSupportTicket; statusChanged: string | null } | null> {
  const { status, columns, effortMinutes } = patch;
  let currentTicket: DbSupportTicket = dbTicket;
  let statusChanged: string | null = null;

  // Handle status change through support_change_status
  if (status !== undefined && status !== dbTicket.status) {
    const { data: statusTicket, error: statusError } = await supabase.rpc(
      "support_change_status",
      {
        p_ticket_id: dbTicket.id,
        p_to_status: status,
        p_actor_id: actorId,
        p_actor_kind: "agent",
        p_effort_minutes: effortMinutes !== undefined ? effortMinutes : null,
      }
    );

    if (statusError) {
      if (handleDbError(statusError, res)) return null;
      console.error("support_change_status RPC error:", statusError);
      res.status(400).json({ success: false, error: statusError.message });
      return null;
    }

    currentTicket = statusTicket;
    statusChanged = status;
    onStatusChanged?.(currentTicket, status);
  }

  // Handle plain field updates. If effortHours is provided and status is undefined OR equal to the ticket's
  // current status, effort_minutes is saved as a plain update.
  const plainUpdates: Record<string, unknown> = { ...columns };
  if (
    effortMinutes !== undefined &&
    (status === undefined || status === dbTicket.status)
  ) {
    plainUpdates.effort_minutes = effortMinutes;
  }

  if (Object.keys(plainUpdates).length > 0) {
    const { data: updatedTicket, error: updateError } = await supabase
      .from("support_tickets")
      .update(plainUpdates)
      .eq("id", dbTicket.id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating ticket fields:", updateError);
      res
        .status(500)
        .json({ success: false, error: "Failed to update ticket" });
      return null;
    }

    currentTicket = updatedTicket;
  }

  return { ticket: currentTicket, statusChanged };
}
