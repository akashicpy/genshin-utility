import type { SupabaseClient } from '@supabase/supabase-js'
import type { FamilyRow } from '../data/familiesApi'

interface FakeOptions {
  families?: FamilyRow[]
  /** Family ids that characters/weapons "use": deleting them fails like the real foreign key would */
  inUse?: string[]
  isAdmin?: boolean
  /** Start with someone already signed in */
  signedIn?: boolean
  failInsert?: { code?: string; message: string }
  failUploadAt?: number
}

/**
 * Just enough of the Supabase client for our admin code: tables with select/insert/update/delete,
 * a storage bucket, auth and rpc. Everything lives in memory so tests can inspect it afterwards.
 */
export function createFakeSupabase(options: FakeOptions = {}) {
  const rows: FamilyRow[] = [...(options.families ?? [])]
  const files = new Map<string, { blob: Blob; options: Record<string, unknown> }>()
  const removed: string[] = []
  let uploads = 0
  let session: { user: { id: string } } | null = options.signedIn ? { user: { id: 'me' } } : null
  let authCallback: ((event: string, session: unknown) => void) | null = null

  const ok = (data: unknown = null) => ({ data, error: null })

  const client = {
    from(_table: string) {
      return {
        select: () => ({ order: async () => ok([...rows]) }),
        insert: async (row: FamilyRow) => {
          if (options.failInsert) return { data: null, error: options.failInsert }
          if (rows.some((r) => r.id === row.id)) return { data: null, error: { code: '23505', message: 'duplicate key' } }
          rows.push(row)
          return ok()
        },
        update: (patch: Partial<FamilyRow>) => ({
          eq: (_column: string, value: string) => ({
            select: async () => {
              const target = rows.find((r) => r.id === value)
              if (!target) return ok([])
              Object.assign(target, patch)
              return ok([target])
            },
          }),
        }),
        delete: () => ({
          eq: (_column: string, value: string) => ({
            select: async () => {
              if (options.inUse?.includes(value)) return { data: null, error: { code: '23503', message: 'fk violation' } }
              const index = rows.findIndex((r) => r.id === value)
              if (index === -1) return ok([])
              const [gone] = rows.splice(index, 1)
              return ok([gone])
            },
          }),
        }),
      }
    },
    storage: {
      from: (_bucket: string) => ({
        upload: async (path: string, blob: Blob, opts: Record<string, unknown>) => {
          uploads++
          if (options.failUploadAt === uploads) return { data: null, error: { message: 'upload exploded' } }
          files.set(path, { blob, options: opts })
          return ok({ path })
        },
        remove: async (paths: string[]) => {
          for (const p of paths) {
            files.delete(p)
            removed.push(p)
          }
          return ok()
        },
      }),
    },
    rpc: async (_fn: string) => ok(options.isAdmin ?? false),
    auth: {
      getSession: async () => ok({ session }),
      onAuthStateChange: (callback: (event: string, session: unknown) => void) => {
        authCallback = callback
        return { data: { subscription: { unsubscribe: () => { } } } }
      },
      signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
        if (password !== 'correct-password') return { data: { session: null }, error: { message: 'Invalid login credentials' } }
        session = { user: { id: email } }
        return { data: { session }, error: null }
      },
      signOut: async () => {
        session = null
        return { error: null }
      },
    },
  }

  return {
    client: client as unknown as SupabaseClient,
    rows,
    files,
    removed,
    emitAuth: (next: unknown) => authCallback?.('SIGNED_IN', next),
  }
}

/** A tiny pretend image */
export const fakeBlob = (label = 'x') => new Blob([label], { type: 'image/webp' })