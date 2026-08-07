/**
 * Supabase Client Initialization
 *
 * Two clients are exported:
 *  1. supabase         — Uses the anon key; safe for client-side usage.
 *                        Respects Row-Level Security (RLS) policies.
 *  2. supabaseAdmin    — Uses the service-role key; server-side ONLY.
 *                        Bypasses RLS — used in API routes for full DB access.
 *
 * Both clients are singletons (created once, reused across requests).
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// ── Environment variable validation ──────────────────────────────

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

/**
 * Quick check: returns true when valid Supabase credentials are configured.
 * API routes use this to fall back to in-memory mode gracefully when DB
 * is not yet set up (e.g., during local development without Supabase).
 */
export function isSupabaseConfigured(): boolean {
  return (
    supabaseUrl.startsWith('https://') &&
    supabaseAnonKey.length > 20 &&
    supabaseServiceKey.length > 20
  );
}

// ── Public client (anon key — respects RLS) ──────────────────────

let _supabase: SupabaseClient | null = null;

/** Returns the public Supabase client (anon key, RLS-enforced) */
export function getSupabase(): SupabaseClient {
  if (!_supabase) {
    _supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });
  }
  return _supabase;
}

// ── Admin client (service-role key — bypasses RLS) ───────────────

let _supabaseAdmin: SupabaseClient | null = null;

/**
 * Returns the admin Supabase client (service-role key).
 * ⚠️  ONLY use in server-side API routes — never expose to the client.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!_supabaseAdmin) {
    _supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });
  }
  return _supabaseAdmin;
}
