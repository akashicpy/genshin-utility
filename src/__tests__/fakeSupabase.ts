import type { SupabaseClient } from '@supabase/supabase-js'
import type { FamilyRow } from '../data/familiesApi'

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

interface FakeOptions {
  families?: FamilyRow[]
  characters?: Row[]
  weapons?: Row[]
  /** Family ids that characters/weapons "use": deleting them fails like the real foreign key would */
  inUse?: string[]
  isAdmin?: boolean
  /** Start with someone already signed in */
  signedIn?: boolean
  failInsert?: { code?: string; message: string }
  failUploadAt?: number
}

/** A record of one database read, so tests can check what was (not) requested */
export interface RecordedQuery {
  table: string
  eq: Record<string, unknown>
  in: Record<string, unknown[]>
  ilike: Record<string, string>
  range: [number, number] | null
  limit: number | null
}

/** Awaitable query builder: collect filters, then compute the answer when awaited. */
class FakeQuery {
  private eqs: Record<string, unknown> = {}
  private ins: Record<string, unknown[]> = {}
  private likes: Record<string, string> = {}
  private orders: string[] = []
  private span: [number, number] | null = null
  private max: number | null = null

  constructor(
    private table: string,
    private list: Row[],
    private log: RecordedQuery[],
  ) { }

  eq(column: string, value: unknown) {
    this.eqs[column] = value
    return this
  }
  in(column: string, values: unknown[]) {
    this.ins[column] = values
    return this
  }
  ilike(column: string, pattern: string) {
    this.likes[column] = pattern
    return this
  }
  order(column: string) {
    this.orders.push(column)
    return this
  }
  range(from: number, to: number) {
    this.span = [from, to]
    return this
  }
  limit(count: number) {
    this.max = count
    return this
  }

  then(resolve: (value: { data: Row[]; error: null }) => unknown, reject?: (reason: unknown) => unknown) {
    try {
      this.log.push({ table: this.table, eq: this.eqs, in: this.ins, ilike: this.likes, range: this.span, limit: this.max })
      let rows = this.list.filter((row) => Object.entries(this.eqs).every(([c, v]) => row[c] === v))
      rows = rows.filter((row) => Object.entries(this.ins).every(([c, vs]) => vs.includes(row[c])))
      rows = rows.filter((row) =>
        Object.entries(this.likes).every(([c, pattern]) => {
          const needle = pattern.replace(/^%|%$/g, '').replace(/\\([\\%_])/g, '$1').toLowerCase()
          return String(row[c]).toLowerCase().includes(needle)
        }),
      )
      rows = [...rows].sort((a, b) => {
        for (const column of this.orders) {
          const result = String(a[column]).localeCompare(String(b[column]))
          if (result !== 0) return result
        }
        return 0
      })
      if (this.span) rows = rows.slice(this.span[0], this.span[1] + 1)
      if (this.max !== null) rows = rows.slice(0, this.max)
      return Promise.resolve({ data: rows, error: null }).then(resolve, reject)
    } catch (error) {
      return Promise.reject(error).then(resolve, reject)
    }
  }
}

/**
 * Just enough of the Supabase client for our admin code: tables with select/insert/update/delete,
 * a storage bucket, auth and rpc. Everything lives in memory so tests can inspect it afterwards.
 */
export function createFakeSupabase(options: FakeOptions = {}) {
  const tables: Record<string, Row[]> = {
    material_families: [...(options.families ?? [])],
    characters: [...(options.characters ?? [])],
    weapons: [...(options.weapons ?? [])],
  }
  const files = new Map<string, { blob: Blob; options: Record<string, unknown> }>()
  const removed: string[] = []
  const queries: RecordedQuery[] = []
  let uploads = 0
  let session: { user: { id: string } } | null = options.signedIn ? { user: { id: 'me' } } : null
  let authCallback: ((event: string, session: unknown) => void) | null = null

  const ok = (data: unknown = null) => ({ data, error: null })

  const client = {
    from(table: string) {
      const list = (tables[table] ??= [])
      return {
        select: (_columns?: string) => new FakeQuery(table, list, queries),
        insert: async (row: Row) => {
          if (options.failInsert) return { data: null, error: options.failInsert }
          if (list.some((r) => r.id === row.id)) return { data: null, error: { code: '23505', message: 'duplicate key' } }
          list.push({ ...row })
          return ok()
        },
        update: (patch: Row) => ({
          eq: (_column: string, value: string) => ({
            select: async () => {
              const target = list.find((r) => r.id === value)
              if (!target) return ok([])
              Object.assign(target, patch)
              return ok([target])
            },
          }),
        }),
        delete: () => ({
          eq: (_column: string, value: string) => ({
            select: async () => {
              if (table === 'material_families' && options.inUse?.includes(value)) {
                return { data: null, error: { code: '23503', message: 'fk violation' } }
              }
              const index = list.findIndex((r) => r.id === value)
              if (index === -1) return ok([])
              const [gone] = list.splice(index, 1)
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
    tables,
    /** The material_families table (kept under this name for the older tests) */
    rows: tables.material_families as FamilyRow[],
    files,
    removed,
    /** Every list/search request made so far */
    queries,
    emitAuth: (next: unknown) => authCallback?.('SIGNED_IN', next),
  }
}

/** A tiny pretend image */
export const fakeBlob = (label = 'x') => new Blob([label], { type: 'image/webp' })