import { supabase } from "./profile.client.js";

// Sets hasProfile=true on the profile owner's sign-in account while keeping the rest of its metadata. Never throws
// (moved out of routes/profile.ts unchanged, R-9s).
export async function setHasProfile(
  profileUserId: string,
  existingUserMetadata: object
) {
  try {
    const mergedMetadata = {
      ...existingUserMetadata,
      hasProfile: true,
      welcome_email_sent: true, // Ensure flag is set even if existing account
    };

    // Update user metadata with merged data
    const { error: metadataError } = await supabase.auth.admin.updateUserById(
      profileUserId,
      {
        user_metadata: mergedMetadata,
      }
    );

    if (metadataError) {
      console.error(
        "Error updating user metadata with hasProfile flag:",
        metadataError
      );
    } else {
      console.log(
        `Successfully updated hasProfile flag for user ${profileUserId}`
      );
    }
  } catch (metadataError) {
    // Log error but don't fail the profile creation
    console.error(
      "Error updating user metadata with hasProfile flag:",
      metadataError
    );
  }
}
