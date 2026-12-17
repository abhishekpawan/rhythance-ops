import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// The service-role client the jobseekers routes use (moved out of routes/jobseekers.ts unchanged, R-9s)
// Initialize a Supabase client with the SERVICE_KEY for backend operations
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error(
    "CRITICAL: Missing Supabase URL or Service Key for jobseekers route."
  );
  // Optional: throw an error or exit if this is critical
}

// Create a Supabase client instance specifically for this route using the service key
// This bypasses RLS policies, relying on the middleware for access control.
export const supabaseAdmin = createClient(supabaseUrl!, supabaseServiceKey!);
