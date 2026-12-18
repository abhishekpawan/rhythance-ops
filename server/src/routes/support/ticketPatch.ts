import { Router, Request, Response } from "express";
import { validate as validateUuid } from "uuid";
import { authenticateToken } from "../../middleware/auth.js";
import { supabase } from "../../services/support.db.js";
import { patchableTicketFields } from "../../services/support.permissions.js";
import {
  parseTicketPatch,
  STATUS_TELLS_REQUESTER,
} from "../../services/support.patchFields.js";
import { serializeTicket } from "../../services/support.serializers.js";
import { notFoundResponse } from "../../services/support.errors.js";
import { sendStatusChangedEmail } from "../../services/support.email.js";
import { applyTicketPatch } from "../../services/support.applyPatch.js";

const router = Router();

/**
 * PATCH /api/support/tickets/:id (agent only)
 * optional { status, priority, title, assignedTo, effortHours }.
 * Who may change which field is the table in support.permissions.ts, and what each field accepts is the table in
 * support.patchFields.ts. Validates ALL fields before any RPC or update.
 * effort_minutes = round(hours * 60). Status goes through support_change_status.
 * If effortHours is provided and status is undefined or unchanged, saves effort_minutes as plain update.
 */
router.patch(
  "/tickets/:id",
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const allowedFields = patchableTicketFields(req.user);
      if (allowedFields.length === 0) {
        return notFoundResponse(res);
      }

      const { id } = req.params;
      if (!validateUuid(id)) {
        return notFoundResponse(res);
      }

      const { data: dbTicket, error: ticketError } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("id", id)
        .single();

      if (ticketError || !dbTicket) {
        return notFoundResponse(res);
      }

      const patch = parseTicketPatch(req.body || {}, allowedFields);
      if (!patch.ok) {
        return res.status(400).json({ success: false, error: patch.error });
      }
      // ALL validations passed. Apply mutations (the status email goes out as soon as the status has changed).
      const applied = await applyTicketPatch(
        res,
        dbTicket,
        patch,
        req.user!.id,
        (ticket, status) => {
          // Email requester when status becomes waiting_on_client or resolved
          if (STATUS_TELLS_REQUESTER.has(status)) {
            sendStatusChangedEmail(ticket, status).catch((err) => {
              console.error(
                "Fire-and-forget sendStatusChangedEmail error:",
                err?.message || err
              );
            });
          }
        }
      );
      if (!applied) return;
      const currentTicket = applied.ticket;

      return res.json({
        success: true,
        ticket: serializeTicket(currentTicket, req.user),
      });
    } catch (err: any) {
      console.error("PATCH /tickets/:id unhandled error:", err?.message || err);
      return res
        .status(500)
        .json({ success: false, error: "Internal server error" });
    }
  }
);

export default router;
