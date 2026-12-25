
// NexLi - Supabase connection
// Replace both placeholders with your Supabase project details.

const SUPABASE_URL = "https://supabase.com/dashboard/project/sizkrezvikliruhptcqp";
const SUPABASE_ANON_KEY = "sb_publishable_x2aeKAWcxZSh52UADAqAXQ_1AeWw0FT";

window.nexliSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
