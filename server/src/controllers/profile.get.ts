import { Request, Response } from "express";
import { ProfileData, Document, DbJobseekerProfile } from "../types.js";
import { supabase } from "../services/profile.client.js";

export const getProfile = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const userId = req.user.id;

    // Get profile from database
    const { data, error } = await supabase
      .from("jobseeker_profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) {
      console.error("Error fetching profile:", error);
      return res.status(500).json({ error: "Failed to fetch profile" });
    }

    if (!data) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // Decrypt sensitive fields and convert to camelCase
    const dbProfile = data as DbJobseekerProfile;
    const profileData: Partial<ProfileData> = {};

    // Convert all fields from snake_case to camelCase
    Object.entries(dbProfile).forEach(([key, value]) => {
      if (key === "documents") {
        // Keep documents as is - they're already in camelCase in the JSONB
        profileData.documents = value as Document[];
      } else if (key === "rejection_reason") {
        // Handle rejection reason specifically
        profileData.rejectionReason = value;
      } else if (key.includes("_")) {
        // Convert snake_case to camelCase
        const camelKey = key.replace(/_([a-z])/g, (m, p1) =>
          p1.toUpperCase()
        ) as keyof ProfileData;
        profileData[camelKey] = value;
      } else {
        // For keys that are already camelCase (unlikely), pass them directly
        profileData[key as keyof ProfileData] = value;
      }
    });

    return res.status(200).json({ profile: profileData });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return res.status(500).json({ error: "An unexpected error occurred" });
  }
};
