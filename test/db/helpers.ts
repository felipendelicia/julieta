import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const dbConfigured = Boolean(url && anonKey && serviceKey);

export function anonClient() {
  return createClient(url!, anonKey!, { auth: { persistSession: false } });
}

export function serviceClient() {
  return createClient(url!, serviceKey!, { auth: { persistSession: false } });
}
