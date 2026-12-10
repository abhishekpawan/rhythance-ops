import { useState } from "react";
import { createPortal } from "react-dom";
import { LifeBuoy } from "lucide-react";
import { useLanguage } from "../../contexts/language/language-provider";
import { HelpRequestModal } from "./HelpRequestModal";
import "../../styles/components/signed-out-help.css";

/** The "Help" button of the signed-out pages (icon only on a very narrow screen); opens the help request form. */
export function HelpButton() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const label = t("support.signedOutHelp.helpButton");

  return (
    <>
      <button
        type="button"
        className="help-button"
        aria-label={t("support.signedOutHelp.helpAriaLabel")}
        title={label}
        onClick={() => setOpen(true)}
      >
        <LifeBuoy size={18} aria-hidden="true" />
        <span className="help-button-text">{label}</span>
      </button>
      {open &&
        // in the page body, not the header, so the fixed header's stacking and button rules do not reach the form
        createPortal(
          <HelpRequestModal onClose={() => setOpen(false)} />,
          document.body
        )}
    </>
  );
}
