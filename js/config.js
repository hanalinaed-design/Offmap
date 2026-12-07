/* IngNaMap · 잉나맵 — settings.

   Leave SUPABASE_URL empty and the site runs in "device mode":
   everything works, but points, saves and notes stay in each visitor's browser.

   Fill both values (Supabase → Project Settings → API) to switch on:
   Google sign-in, notes shared between all visitors, synced points and saves.
   The anon key is meant to be public; the database rules in supabase/schema.sql protect the data.

   AI_FUNCTION: name of the Supabase Edge Function from supabase/functions/ai.
   Leave it empty to hide the AI buttons. */
window.OFFMAP_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  AI_FUNCTION: ""
};
