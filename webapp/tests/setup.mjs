/* Lets `node --test` load the app's own files: it fills in the missing file extensions and the "@/" shortcut for src/. */
import { register } from "node:module";

register("./resolve.mjs", import.meta.url);

// Tests must never reach the real database or AI, whatever is in the local .env file.
for (const key of ["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY", "AI_API_KEY"]) {
  process.env[key] = "";
}
process.env.SERVER_CACHE_DISK = "0";
