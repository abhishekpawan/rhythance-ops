import { Router, Request, Response, NextFunction } from "express";
import { validate as validateUuid } from "uuid";
import { authenticateToken } from "../../middleware/auth.js";
import { messageCreateLimiter } from "../../middleware/supportRateLimits.js";
import { supabase } from "../../services/support.db.js";
import { patchableTicketFields } from "../../services/support.permissions.js";
import {
  parseTicketPatch,
  STATUS_TELLS_REQUESTER,
} from "../../services/support.patchFields.js";
import {
  applyTicketPatch,
  patchChangesTicket,
} from "../../services/support.applyPatch.js";
import {
  serializeMessage,
  serializeTicket,
} from "../../services/support.serializers.js";
import {
  validateAttachments,
  insertAttachmentRows,
} from "../../services/support.attachments.js";
import {
  handleDbError,
  notFoundResponse,
} from "../../services/support.errors.js";
import {
  sendAgentReplyEmail,
  sendStatusChangedEmail,
} from "../../services/support.email.js";

const router = Router();

const MAX_MESSAGES = 200;

const bad = (res: Response, error: string) =>
  res.status(400).json({ success: false, error });

/** The message allowance counts only when the request carries a message (a save of fields alone is not a message). */
const limitWhenMessage = (req: Request, res: Response, next: NextFunction) => {
  const body = req.body?.body;
  if (typeof body === "string" && body.trim())
    return messageCreateLimiter(req, res, next);
  return next();
};

/**
 * POST /api/support/tickets/:id/agent-update (agent only)
 * One save of the agent's form: optional { body, isInternal, attachments } (as POST messages) and the PATCH fields
 * { status, priority, title, assignedTo, effortHours } (as PATCH). Everything is checked before anything is written;
 * then the status and fields are applied (support.applyPatch.ts, shared with PATCH), then the message. At most ONE
 * email goes to the requester: the reply (with the new status in it when the status changed) or, with no public
 * reply, the status email when the new status tells the requester. Priority, hours, title, assignee and internal
 * notes never email.
 */
router.post(
  "/tickets/:id/agent-update",
  authenticateToken,
  limitWhenMessage,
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

      const input = req.body || {};
      const patch = parseTicketPatch(input, allowedFields);
      if (!patch.ok) return bad(res, patch.error);

      const { body, isInternal, attachments } = input;
      if (body !== undefined && body !== null && typeof body !== "string") {
        return bad(res, "body must be text");
      }
      if (typeof body === "string" && body.length > 10000) {
        return bad(res, "body exceeds 10000 characters");
      }
      const hasMessage = typeof body === "string" && body.trim().length > 0;
      const hasAttachments =
        Array.isArray(attachments) && attachments.length > 0;
      if (hasAttachments && !hasMessage) {
        return bad(res, "attachments need a message");
      }
      if (hasAttachments) {
        const validation = await validateAttachments(attachments, req.user!.id);
        if (!validation.success) return bad(res, validation.error as string);
      }
      if (!hasMessage && !patchChangesTicket(dbTicket, patch)) {
        return bad(res, "nothing to save");
      }
      if (hasMessage) {
        // Asked before the status is changed, so a status change is never applied and the message then refused.
        const { count } = await supabase
          .from("support_ticket_messages")
          .select("id", { count: "exact", head: true })
          .eq("ticket_id", dbTicket.id);
        if ((count ?? 0) >= MAX_MESSAGES) {
          handleDbError(
            {
              message: `MESSAGE_LIMIT: Ticket ${dbTicket.id} already has ${count} messages (maximum ${MAX_MESSAGES})`,
            },
            res
          );
          return;
        }
      }

      // ALL validations passed. Apply mutations: status and fields, then the message, then its files.
      const applied = await applyTicketPatch(
        res,
        dbTicket,
        patch,
        req.user!.id
      );
      if (!applied) return;
      const { ticket, statusChanged } = applied;

      let message: { id: string } | null = null;
      const attachmentCount = hasAttachments ? attachments.length : 0;
      if (hasMessage) {
        const { data, error } = await supabase.rpc("support_add_message", {
          p_ticket_id: dbTicket.id,
          p_author_id: req.user!.id,
          p_author_name: "Support Team",
          p_author_kind: "agent",
          p_body: body.trim(),
          p_is_internal: Boolean(isInternal),
        });
        if (error) {
          if (handleDbError(error, res)) return;
          console.error("support_add_message RPC error:", error);
          return bad(res, error.message);
        }
        const added: { id: string } = data;
        message = added;

        if (hasAttachments) {
          const attResult = await insertAttachmentRows(
            dbTicket.id,
            added.id,
            req.user!.id,
            attachments
          );
          if (!attResult.success) return bad(res, attResult.error as string);
        }
      }

      // At most one email, after every write succeeded (fire-and-forget).
      let emailed: "reply" | "status" | "none" = "none";
      if (hasMessage && !isInternal) {
        emailed = "reply";
        sendAgentReplyEmail(
          ticket,
          body.trim(),
          attachmentCount,
          statusChanged ?? undefined
        ).catch((err) => {
          console.error(
            "Fire-and-forget sendAgentReplyEmail error:",
            err?.message || err
          );
        });
      } else if (statusChanged && STATUS_TELLS_REQUESTER.has(statusChanged)) {
        emailed = "status";
        sendStatusChangedEmail(ticket, statusChanged).catch((err) => {
          console.error(
            "Fire-and-forget sendStatusChangedEmail error:",
            err?.message || err
          );
        });
      }

      return res.json({
        success: true,
        ticket: serializeTicket(ticket, req.user),
        message: message ? serializeMessage(message, true) : null,
        emailed,
      });
    } catch (err: any) {
      console.error(
        "POST /tickets/:id/agent-update unhandled error:",
        err?.message || err
      );
      return res
        .status(500)
        .json({ success: false, error: "Internal server error" });
    }
  }
);

export default router;
