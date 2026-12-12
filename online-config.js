// =========================================================
// ONLINE SETTINGS: where the game's database is (Supabase)
// Find them in Supabase: Project Settings -> API Keys / Data API.
//
// SECURITY: these two are PUBLIC on purpose. Every player's browser
// gets them anyway. The database protects itself with Row Level
// Security (see supabase/*.sql).
// NEVER put here: the "secret" / "service_role" key or the database
// password. Those can do ANYTHING and must stay in the dashboard.
//
// Left empty = the game works offline only (no account button).
// =========================================================
const ONLINE_CONFIG = {
  url: "https://ixyvnjrnitqbetbahdjc.supabase.co",   // like "https://abcdefgh.supabase.co"
  key: "sb_publishable_vpbKKOVh1lgSgKEIUJTBCw_ogQb3phJ",   // the "publishable" key (sb_publishable_...) or the old "anon" key
};
