import { DbSupportTicket, SupportTicket } from "../types.js";

/** Marker stored in `requester_roles` for a ticket raised from the public (signed-out) help form. */
export const SIGNED_OUT_ROLE = "signed_out";

/** True when the ticket was raised by someone who could not sign in (both the database and the serialized shape). */
export function isSignedOutTicket(
  ticket: DbSupportTicket | SupportTicket
): boolean {
  const roles =
    "requester_roles" in ticket
      ? ticket.requester_roles
      : (ticket as SupportTicket).requesterRoles;
  return Array.isArray(roles) && roles.includes(SIGNED_OUT_ROLE);
}

/**
 * A signed-out requester cannot open the portal link, so the email asks them to reply and the reply goes to the
 * support team's address. Nothing is set when the ticket is a normal one or no support address is configured.
 */
export function signedOutReplyOptions(
  ticket: DbSupportTicket | SupportTicket,
  recipients: { to: string[] } | null
): { replyTo?: string; replyByEmail?: boolean } {
  const replyTo = recipients?.to[0];
  if (!replyTo || !isSignedOutTicket(ticket)) return {};
  return { replyTo, replyByEmail: true };
}
