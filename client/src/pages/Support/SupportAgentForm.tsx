import React from "react";
import { Send, AlertCircle } from "lucide-react";
import { useLanguage } from "../../contexts/language/language-provider";
import { SupportAttachmentUploader } from "./SupportAttachmentUploader";
import { SupportAgentFields } from "./SupportAgentFields";
import {
  CreateAttachmentInput,
  SupportTicket,
  SupportTicketPriority,
  SupportTicketStatus,
} from "../../types/support";

interface SupportAgentFormProps {
  ticket: SupportTicket;
  body: string;
  onBodyChange: (body: string) => void;
  onAttachmentsChange: (attachments: CreateAttachmentInput[]) => void;
  /** changes when a save succeeded: starts the file list again from empty */
  uploaderKey: number;
  isUploading: boolean;
  onUploadingChange: (uploading: boolean) => void;
  isInternal: boolean;
  onIsInternalChange: (isInternal: boolean) => void;
  agentStatus: SupportTicketStatus;
  onAgentStatusChange: (status: SupportTicketStatus) => void;
  agentPriority: SupportTicketPriority;
  onAgentPriorityChange: (priority: SupportTicketPriority) => void;
  agentEffortHours: string;
  onAgentEffortHoursChange: (hours: string) => void;
  /** a field differs from the ticket */
  fieldsChanged: boolean;
  saving: boolean;
  error: string | null;
  onSave: (e: React.FormEvent) => void;
}

/** The agent's one card: reply or note, files, status / priority / hours, the email line and one Save. */
export const SupportAgentForm: React.FC<SupportAgentFormProps> = ({
  ticket,
  body,
  onBodyChange,
  onAttachmentsChange,
  uploaderKey,
  isUploading,
  onUploadingChange,
  isInternal,
  onIsInternalChange,
  agentStatus,
  onAgentStatusChange,
  agentPriority,
  onAgentPriorityChange,
  agentEffortHours,
  onAgentEffortHoursChange,
  fieldsChanged,
  saving,
  error,
  onSave,
}) => {
  const { t } = useLanguage();
  const hasMessage = body.trim().length > 0;

  return (
    <div className="support-reply-card">
      <h3 className="support-reply-title">{t("support.agent.formTitle")}</h3>

      {error && (
        <div
          className="error-message mb-3 flex items-center gap-2"
          role="alert"
        >
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={onSave}>
        <div className="form-group mb-3">
          <textarea
            className="form-textarea"
            rows={4}
            value={body}
            onChange={(e) => onBodyChange(e.target.value)}
            placeholder={t("support.ticket.replyPlaceholder")}
            disabled={saving}
          />
        </div>

        <div className="mb-4">
          <SupportAttachmentUploader
            key={uploaderKey}
            onAttachmentsChange={onAttachmentsChange}
            onUploadingChange={onUploadingChange}
            disabled={saving}
          />
        </div>

        <SupportAgentFields
          ticket={ticket}
          agentStatus={agentStatus}
          onAgentStatusChange={onAgentStatusChange}
          agentPriority={agentPriority}
          onAgentPriorityChange={onAgentPriorityChange}
          agentEffortHours={agentEffortHours}
          onAgentEffortHoursChange={onAgentEffortHoursChange}
          hasMessage={hasMessage}
          isInternal={isInternal}
          disabled={saving}
        />

        <div className="flex justify-between items-center">
          <label className="flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="form-checkbox"
              checked={isInternal}
              onChange={(e) => onIsInternalChange(e.target.checked)}
              style={{ accentColor: "#d97706" }}
            />
            <span
              className="checkbox-label"
              style={{ fontSize: "13px", fontWeight: 500 }}
            >
              {t("support.ticket.checkboxInternalNote")}
            </span>
          </label>

          <button
            type="submit"
            className="button primary button-icon"
            disabled={(!hasMessage && !fieldsChanged) || saving || isUploading}
          >
            <Send size={16} />
            <span>
              {saving
                ? t("support.agent.saving")
                : t("support.agent.saveButton")}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
