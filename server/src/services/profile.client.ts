import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// The service-role client the profile routes use (moved out of routes/profile.ts unchanged, R-9s)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

export const supabase = createClient(supabaseUrl, supabaseKey);
