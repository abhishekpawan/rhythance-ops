import React from "react";
import { useLanguage } from "../../contexts/language/language-provider";
import {
  SupportTicket,
  SupportTicketPriority,
  SupportTicketStatus,
} from "../../types/support";
import { agentEmailKind, getNextStatuses } from "./supportTicketHelpers";

interface SupportAgentFieldsProps {
  ticket: SupportTicket;
  agentStatus: SupportTicketStatus;
  onAgentStatusChange: (status: SupportTicketStatus) => void;
  agentPriority: SupportTicketPriority;
  onAgentPriorityChange: (priority: SupportTicketPriority) => void;
  agentEffortHours: string;
  onAgentEffortHoursChange: (hours: string) => void;
  /** the reply box has text */
  hasMessage: boolean;
  /** the reply is an internal note */
  isInternal: boolean;
  disabled: boolean;
}

/** Status, priority and hours of the agent's one form, and the line that says which email this save sends. */
export const SupportAgentFields: React.FC<SupportAgentFieldsProps> = ({
  ticket,
  agentStatus,
  onAgentStatusChange,
  agentPriority,
  onAgentPriorityChange,
  agentEffortHours,
  onAgentEffortHoursChange,
  hasMessage,
  isInternal,
  disabled,
}) => {
  const { t } = useLanguage();

  const statusChanged = agentStatus !== ticket.status;
  const kind = agentEmailKind({
    hasMessage,
    isInternal,
    statusChanged,
    newStatus: agentStatus,
  });
  const name = ticket.requesterName || t("support.ticket.requesterAuthor");
  const previewKey =
    kind === "reply"
      ? statusChanged
        ? "support.agent.previewReplyStatus"
        : "support.agent.previewReply"
      : kind === "status"
        ? "support.agent.previewStatus"
        : "support.agent.previewNone";

  return (
    <>
      <div className="support-agent-grid">
        <div>
          <label
            htmlFor="agent-status-select"
            className="form-label"
            style={{ fontSize: "12px" }}
          >
            {t("support.agent.statusLabel")}
          </label>
          <select
            id="agent-status-select"
            className="form-input"
            value={agentStatus}
            onChange={(e) =>
              onAgentStatusChange(e.target.value as SupportTicketStatus)
            }
            disabled={disabled}
          >
            <option value={ticket.status}>
              {t(`support.status.${ticket.status}`)} (
              {t("support.agent.currentStatus")})
            </option>
            {getNextStatuses(ticket.status).map((st) => (
              <option key={st} value={st}>
                {t(`support.status.${st}`)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="agent-priority-select"
            className="form-label"
            style={{ fontSize: "12px" }}
          >
            {t("support.agent.priorityLabel")}
          </label>
          <select
            id="agent-priority-select"
            className="form-input"
            value={agentPriority}
            onChange={(e) =>
              onAgentPriorityChange(e.target.value as SupportTicketPriority)
            }
            disabled={disabled}
          >
            <option value="p1">P1 - Urgent</option>
            <option value="p2">P2 - High</option>
            <option value="p3">P3 - Normal</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="agent-effort-hours"
            className="form-label"
            style={{ fontSize: "12px" }}
          >
            {t("support.agent.hoursSpent")}
          </label>
          <input
            id="agent-effort-hours"
            type="number"
            step="0.1"
            min="0"
            max="1000"
            className="form-input"
            value={agentEffortHours}
            onChange={(e) => onAgentEffortHoursChange(e.target.value)}
            placeholder="0.00"
            disabled={disabled}
          />
        </div>
      </div>

      <p
        className="text-muted support-agent-email-preview"
        style={{ fontSize: "13px", margin: "0 0 1rem" }}
      >
        {t(previewKey, { name })}
      </p>
    </>
  );
};
