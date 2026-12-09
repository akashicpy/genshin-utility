import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** False until you add your keys to .env, so the app can show a helpful message instead of crashing. */
export const isSupabaseConfigured = Boolean(url && key)

let client: SupabaseClient | null = null

/** One shared client for the whole app, created the first time it is needed. */
export function getSupabase(): SupabaseClient {
  if (!url || !key) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.')
  }
  if (!client) client = createClient(url, key)
  return client
}