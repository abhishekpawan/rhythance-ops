import { useCallback } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { decodeFilePath } from "../decodeFilePath";

export function useConsentSigningSignedUrl() {
  // Function to generate signed URL for document preview
  const getSignedUrl = useCallback(
    async (filePath: string): Promise<string | null> => {
      try {
        const decodedPath = decodeFilePath(filePath);

        const { data, error } = await supabase.storage
          .from("consent-documents")
          .createSignedUrl(decodedPath, 300); // 5 minutes expiry

        if (error) {
          console.error("Error creating signed URL:", error);
          return null;
        }

        console.log(`Signed URL created successfully for consent document`);
        return data?.signedUrl || null;
      } catch (err) {
        console.error("Error in getSignedUrl:", err);
        return null;
      }
    },
    []
  );

  return { getSignedUrl };
}
