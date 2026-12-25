
// NexLi - Supabase connection

const SUPABASE_URL = "https://supabase.com/dashboard/project/sizkrezvikliruhptcqp";
const SUPABASE_PUBLIC_KEY = "sb_publishable_x2aeKAWcxZSh52UADAqAXQ_1AeWw0FT";

if (
  !SUPABASE_URL.startsWith("https://") ||
  SUPABASE_PUBLIC_KEY.includes("PASTE_YOUR")
) {
  console.error("NexLi: Add your Supabase project URL and public key.");
} else {
  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLIC_KEY
  );

  console.log("NexLi database connection initialized.");
}
