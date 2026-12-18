import {
  AgentUpdateTicketInput,
  SupportTicket,
  SupportTicketPriority,
  SupportTicketStatus,
} from "../../types/support";

// Allowed next statuses for agent transition
export const getNextStatuses = (
  current: SupportTicketStatus
): SupportTicketStatus[] => {
  switch (current) {
    case "open":
      return ["in_progress", "waiting_on_client", "resolved"];
    case "in_progress":
      return ["waiting_on_client", "resolved"];
    case "waiting_on_client":
      return ["in_progress", "resolved"];
    case "resolved":
      return ["closed", "in_progress"];
    case "closed":
      return ["in_progress"];
    default:
      return [];
  }
};

export const formatTicketNumber = (num: number): string => {
  return `SUP-${String(num).padStart(4, "0")}`;
};

export const formatDate = (isoStr?: string | null): string => {
  if (!isoStr) return "—";
  try {
    return new Date(isoStr).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoStr;
  }
};

// The statuses that email the requester when an agent sets them (same rule as the server: STATUS_TELLS_REQUESTER).
const STATUS_TELLS_REQUESTER: ReadonlySet<string> = new Set([
  "waiting_on_client",
  "resolved",
]);

export type AgentEmailKind = "reply" | "status" | "none";

/**
 * Which email one agent save sends, by the server's rule: a public reply sends the reply (it carries a new status
 * too); otherwise a changed status that tells the requester sends the status email; everything else sends nothing.
 */
export const agentEmailKind = (args: {
  hasMessage: boolean;
  isInternal: boolean;
  statusChanged: boolean;
  newStatus: SupportTicketStatus;
}): AgentEmailKind => {
  if (args.hasMessage && !args.isInternal) return "reply";
  if (args.statusChanged && STATUS_TELLS_REQUESTER.has(args.newStatus)) {
    return "status";
  }
  return "none";
};

/** The hours to send when the typed hours differ from the stored minutes; undefined when empty, invalid or unchanged. */
export const changedEffortHours = (
  storedMinutes: number | null | undefined,
  typed: string
): number | undefined => {
  const text = typed.trim();
  if (!text) return undefined;
  const hours = Number(text);
  if (!Number.isFinite(hours)) return undefined;
  if (storedMinutes != null && Math.round(hours * 60) === storedMinutes) {
    return undefined;
  }
  return hours;
};

/** Only the ticket fields the agent changed in the form (status, priority, hours). */
export const getAgentFieldChanges = (
  ticket: SupportTicket,
  form: {
    status: SupportTicketStatus;
    priority: SupportTicketPriority;
    effortHours: string;
  }
): Pick<AgentUpdateTicketInput, "status" | "priority" | "effortHours"> => {
  const changes: Pick<
    AgentUpdateTicketInput,
    "status" | "priority" | "effortHours"
  > = {};
  if (form.status !== ticket.status) changes.status = form.status;
  if (form.priority !== (ticket.priority || "p3")) {
    changes.priority = form.priority;
  }
  const hours = changedEffortHours(ticket.effortMinutes, form.effortHours);
  if (hours !== undefined) changes.effortHours = hours;
  return changes;
};
