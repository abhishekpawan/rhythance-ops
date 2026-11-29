import type { useClientViewState } from "./useClientViewState";
import type { useClientViewHooks } from "./useClientViewHooks";
import { useLanguage } from "../../../contexts/language/language-provider";

export function ClientViewError(
  props: Pick<ReturnType<typeof useClientViewState>, "error"> &
    Pick<ReturnType<typeof useClientViewHooks>, "navigate">
) {
  const { t } = useLanguage();
  const { error, navigate } = props;
  return (
    <>
      <div className="client-view-container">
        <div className="error-container">
          <p className="error-message">
            {error || t("clientManagement.view.loadFailed")}
          </p>
          <div className="error-actions">
            <button
              className="button "
              onClick={() => navigate("/client-management")}
            >
              {t("clientManagement.view.back")}
            </button>
            <button
              className="button primary"
              onClick={() => window.location.reload()}
            >
              {t("buttons.tryAgain")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
