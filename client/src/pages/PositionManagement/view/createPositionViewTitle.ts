import type { usePositionViewState } from "./usePositionViewState";

export function createPositionViewTitle(
  ctx: Pick<ReturnType<typeof usePositionViewState>, "t"> & {
    position: NonNullable<ReturnType<typeof usePositionViewState>["position"]>;
  }
) {
  const { position, t } = ctx;
  const positionTitle =
    position.title || t("positionManagement.unnamedPosition");

  return { positionTitle };
}
