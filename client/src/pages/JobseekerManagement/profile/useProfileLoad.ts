import { useEffect } from "react";
import { getJobseekerProfile } from "../../../services/api/jobseeker";
import type { useProfileState } from "./useProfileState";

export function useProfileLoad(ctx: ReturnType<typeof useProfileState>) {
  const {
    id,
    isAdmin,
    isRecruiter,
    navigate,
    profile,
    setError,
    setLoading,
    setProfile,
    setSelectedPdfName,
    setSelectedStatus,
    t,
  } = ctx;
  // Update selectedPdfName with translation when t is available
  useEffect(() => {
    setSelectedPdfName(t("jobSeekerProfile.document"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        if (!id) throw new Error(t("messages.profileIdMissing"));
        const data = await getJobseekerProfile(id);
        setProfile(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t("messages.errorOccurred")
        );
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProfile();
    }
  }, [id, isAdmin, isRecruiter, navigate]);

  useEffect(() => {
    if (profile?.verificationStatus) {
      setSelectedStatus(
        profile.verificationStatus as "pending" | "verified" | "rejected"
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.verificationStatus]);

  return {};
}
