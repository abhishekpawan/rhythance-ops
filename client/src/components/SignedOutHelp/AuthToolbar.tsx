import { LanguageToggle } from "../LanguageToggle";
import { ThemeToggle } from "../theme-toggle";
import { HelpButton } from "./HelpButton";
import "../../styles/components/theme-toggle.css";
import "../../styles/components/signed-out-help.css";

/** Help, language and theme controls in the corner of every page a signed-out person sees. */
export function AuthToolbar() {
  return (
    <div className="auth-toolbar">
      <HelpButton />
      <LanguageToggle />
      <ThemeToggle />
    </div>
  );
}
