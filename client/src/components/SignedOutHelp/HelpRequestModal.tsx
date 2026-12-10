import { FormEvent, useState } from "react";
import { Modal } from "../Modal";
import { useLanguage } from "../../contexts/language/language-provider";
import { createSignedOutHelpRequest } from "../../services/api/supportPublic";
import { buildSupportContext } from "../../lib/supportContext";
import "../../styles/components/form.css";
import "../../styles/components/signed-out-help.css";

const MAX_NAME = 100;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 4000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface HelpRequestModalProps {
  onClose: () => void;
}

/**
 * The help form for someone who is not signed in. The modal is mounted only while open, so closing it (Escape,
 * the cross, the Close button) drops the typed text and the next opening gets a new idempotency key.
 */
export function HelpRequestModal({ onClose }: HelpRequestModalProps) {
  const { t, language } = useLanguage();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const validate = (): string | null => {
    const n = name.trim();
    const e = email.trim();
    const m = message.trim();
    if (!n) return t("support.signedOutHelp.errors.nameRequired");
    if (n.length > MAX_NAME)
      return t("support.signedOutHelp.errors.nameTooLong");
    if (!e || e.length > MAX_EMAIL || !EMAIL_PATTERN.test(e)) {
      return t("support.signedOutHelp.errors.emailInvalid");
    }
    if (!m) return t("support.signedOutHelp.errors.messageRequired");
    if (m.length > MAX_MESSAGE) {
      return t("support.signedOutHelp.errors.messageTooLong");
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSending(true);
    try {
      await createSignedOutHelpRequest({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        locale: language,
        context: buildSupportContext(undefined, undefined, language),
        idempotencyKey,
        website,
      });
      setSentTo(email.trim());
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(
        status === 429
          ? t("support.signedOutHelp.errors.rateLimited")
          : t("support.signedOutHelp.errors.generic")
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      ariaLabel={t("support.signedOutHelp.title")}
      title={t("support.signedOutHelp.title")}
      closeLabel={t("support.signedOutHelp.close")}
      classPrefix="signed-out-help-modal"
      onClose={onClose}
    >
      {sentTo !== null ? (
        <div className="signed-out-help-success">
          <p role="status">
            {t("support.signedOutHelp.success", { email: sentTo })}
          </p>
          <button type="button" className="button" onClick={onClose}>
            {t("support.signedOutHelp.close")}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <p className="signed-out-help-intro">
            {t("support.signedOutHelp.intro")}
          </p>
          <div className="form-group">
            <label htmlFor="help-name" className="form-label">
              {t("support.signedOutHelp.nameLabel")}
            </label>
            <input
              id="help-name"
              type="text"
              className="form-input"
              value={name}
              maxLength={MAX_NAME}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="help-email" className="form-label">
              {t("support.signedOutHelp.emailLabel")}
            </label>
            <input
              id="help-email"
              type="email"
              className="form-input"
              value={email}
              maxLength={MAX_EMAIL}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="help-message" className="form-label">
              {t("support.signedOutHelp.messageLabel")}
            </label>
            <textarea
              id="help-message"
              className="form-textarea"
              rows={5}
              value={message}
              maxLength={MAX_MESSAGE}
              placeholder={t("support.signedOutHelp.messagePlaceholder")}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <div className="signed-out-help-honeypot" aria-hidden="true">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
          <p className="signed-out-help-warning">
            {t("support.signedOutHelp.passwordWarning")}
          </p>
          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}
          <button type="submit" className="button" disabled={sending}>
            {sending
              ? t("support.signedOutHelp.sending")
              : t("support.signedOutHelp.send")}
          </button>
        </form>
      )}
    </Modal>
  );
}
