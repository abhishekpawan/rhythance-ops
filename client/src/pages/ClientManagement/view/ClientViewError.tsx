import type { useClientViewState } from "./useClientViewState";
import type { useClientViewHooks } from "./useClientViewHooks";

export function ClientViewError(
  props: Pick<ReturnType<typeof useClientViewState>, "error"> &
    Pick<ReturnType<typeof useClientViewHooks>, "navigate">
) {
  const { error, navigate } = props;
  return (
    <>
      <div className="client-view-container">
        <div className="error-container">
          <p className="error-message">{error || "Failed to load client"}</p>
          <div className="error-actions">
            <button
              className="button "
              onClick={() => navigate("/client-management")}
            >
              Back to Clients
            </button>
            <button
              className="button primary"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
