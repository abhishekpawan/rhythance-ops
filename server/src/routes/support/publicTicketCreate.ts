import { Router, Request, Response } from "express";
import { validate as validateUuid } from "uuid";
import {
  publicTicketGlobalLimiter,
  publicTicketIpLimiter,
} from "../../middleware/supportRateLimits.js";
import { supabase } from "../../services/support.db.js";
import { sanitizeSupportContext } from "../../services/support.context.js";
import { handleDbError } from "../../services/support.errors.js";
import { sendNewTicketEmail } from "../../services/support.email.js";
import { SIGNED_OUT_ROLE } from "../../services/support.signedOut.js";

const router = Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function invalid(res: Response, error: string) {
  return res.status(400).json({ success: false, error, code: "INVALID_INPUT" });
}

/**
 * POST /api/support/public/tickets
 * Help form for people who cannot sign in. No auth. Answers `{ success: true }` and nothing else (no ticket data, and
 * the same answer whether or not the address has an account). Never emails the address the visitor typed: only the
 * support team is notified; later replies go to that address only when an agent writes them.
 */
router.post(
  "/public/tickets",
  publicTicketIpLimiter,
  publicTicketGlobalLimiter,
  async (req: Request, res: Response) => {
    try {
      const { name, email, message, locale, context, idempotencyKey, website } =
        req.body || {};

      // Honeypot: a real visitor never sees this field. Look like a success, do nothing.
      if (typeof website === "string" && website.length > 0) {
        return res.json({ success: true });
      }

      const cleanName = typeof name === "string" ? name.trim() : "";
      if (cleanName.length < 1 || cleanName.length > 100) {
        return invalid(res, "name is required (1 to 100 characters)");
      }

      const cleanEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";
      if (cleanEmail.length > 254 || !EMAIL_PATTERN.test(cleanEmail)) {
        return invalid(res, "A valid email is required");
      }

      const cleanMessage = typeof message === "string" ? message.trim() : "";
      if (cleanMessage.length < 1 || cleanMessage.length > 4000) {
        return invalid(res, "message is required (1 to 4000 characters)");
      }

      if (typeof idempotencyKey !== "string" || !validateUuid(idempotencyKey)) {
        return invalid(res, "Valid idempotencyKey UUID is required");
      }

      // Replay (any owner): same answer, no email, no data about the ticket.
      const { data: existing, error: checkError } = await supabase
        .from("support_tickets")
        .select("id")
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();
      if (checkError) {
        console.error("Error checking idempotency_key:", checkError);
        return res
          .status(500)
          .json({ success: false, error: "Internal server error" });
      }
      if (existing) {
        return res.json({ success: true });
      }

      const firstLine = cleanMessage.split("\n")[0].trim();
      const title = `Sign-in help: ${firstLine.slice(0, 80)}`;
      const finalLocale =
        typeof locale === "string" && locale.trim()
          ? locale.trim().slice(0, 10)
          : "en";

      const { data: ticket, error } = await supabase.rpc(
        "support_create_ticket",
        {
          p_requester_id: null,
          p_requester_name: cleanName,
          p_requester_email: cleanEmail,
          p_requester_roles: [SIGNED_OUT_ROLE],
          p_type: "bug",
          p_urgency: "blocked",
          p_title: title,
          p_description: cleanMessage,
          p_context: sanitizeSupportContext(context, undefined),
          p_locale: finalLocale,
          p_idempotency_key: idempotencyKey,
        }
      );

      if (error) {
        if (handleDbError(error, res)) return;
        console.error("public support_create_ticket RPC error:", error);
        return res
          .status(500)
          .json({ success: false, error: "Internal server error" });
      }

      // Skip the email if the ticket is more than 30 seconds old (a race replay)
      const ticketAgeMs = Date.now() - new Date(ticket.created_at).getTime();
      if (ticketAgeMs <= 30000) {
        sendNewTicketEmail(ticket, 0, cleanMessage).catch((err) => {
          console.error(
            "Fire-and-forget sendNewTicketEmail error:",
            err?.message || err
          );
        });
      }

      return res.json({ success: true });
    } catch (err: any) {
      console.error(
        "POST /public/tickets unhandled error:",
        err?.message || err
      );
      return res
        .status(500)
        .json({ success: false, error: "Internal server error" });
    }
  }
);

export default router;
