import { AppHeader } from "../../../components/AppHeader";
import { ArrowLeft } from "lucide-react";
import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";

export function PositionsHeader(
  props: Pick<ReturnType<typeof useJobSeekerPositionsState>, "t" | "navigate">
) {
  const { navigate, t } = props;
  return (
    <>
      <AppHeader
        title={t("jobSeekerPositions.title")}
        actions={
          <button
            className="button secondary"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={16} />
            {t("jobSeekerPositions.backToDashboard")}
          </button>
        }
      />
    </>
  );
}
