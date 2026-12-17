import type { useDraftsState } from "./useDraftsState";

export function DraftsError(
  props: Pick<ReturnType<typeof useDraftsState>, "error">
) {
  const { error } = props;
  return <>{error && <div className="error-message">{error}</div>}</>;
}
