import { useLanguage } from "../../../contexts/language/language-provider";
import { formatDateTimeCanada } from "../../../utils/dateUtils";

/** "Last saved: <date>" above the form: the moment in Canada Eastern Time, written in the page's language. */
export function PositionCreateLastSaved(props: { lastSaved: string | null }) {
  const { language, t } = useLanguage();
  if (!props.lastSaved) return null;
  return (
    <div className="last-saved position-last-saved">
      {t("positionCreate.info.lastSaved", {
        date: formatDateTimeCanada(
          props.lastSaved,
          { hour12: language !== "fr" }, // French writes "10 h 00", English "10:00 a.m."
          "",
          language === "fr" ? "fr-CA" : "en-CA"
        ),
      })}
    </div>
  );
}
