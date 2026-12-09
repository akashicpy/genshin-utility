import { ref } from 'vue'
import type { Session } from '@supabase/supabase-js'
import { getSupabase, isSupabaseConfigured } from '../lib/supabase'

// Module-level state again: one shared login status for the whole app (see usePlayerData).
const session = ref<Session | null>(null)
const isAdmin = ref(false)
const ready = ref(false)
let initPromise: Promise<void> | null = null

/** Ask the database (the is_admin() function from schema.sql) whether this user is an admin. */
async function checkAdmin() {
  if (!session.value) {
    isAdmin.value = false
    return
  }
  const { data, error } = await getSupabase().rpc('is_admin')
  isAdmin.value = !error && data === true
}

/** Runs once: load any saved login and keep it in sync. Resolves when we know who is signed in. */
function init(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      if (!isSupabaseConfigured) {
        ready.value = true
        return
      }
      const client = getSupabase()
      const { data } = await client.auth.getSession()
      session.value = data.session
      await checkAdmin()
      ready.value = true

      client.auth.onAuthStateChange((_event, next) => {
        session.value = next
        // Don't call Supabase directly inside this callback: it can deadlock. Defer it.
        setTimeout(() => void checkAdmin(), 0)
      })
    })()
  }
  return initPromise
}

export function useAuth() {
  async function signIn(email: string, password: string) {
    const { data, error } = await getSupabase().auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    session.value = data.session
    await checkAdmin()
  }

  async function signOut() {
    await getSupabase().auth.signOut()
    session.value = null
    isAdmin.value = false
  }

  return { session, isAdmin, ready, configured: isSupabaseConfigured, whenReady: init, signIn, signOut }
}