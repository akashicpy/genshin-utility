import type { SupabaseClient } from '@supabase/supabase-js'
import type { FamilyCategory } from '../domain/categories'
import { escapeLike, pageRange, toPage } from './paging'
import type { PageResult } from './paging'
import { removeImages, uploadImage } from './storage'

const TABLE = 'material_families'

export interface FamilyTier {
  name: string
  /** Path inside the images bucket */
  icon?: string
}

export interface FamilyRow {
  id: string
  name: string
  category: FamilyCategory
  tiers: FamilyTier[]
}

interface DbError {
  code?: string
  message: string
}

/** Turn database error codes into messages an admin can act on. */
function friendly(error: DbError): Error {
  if (error.code === '23505') return new Error('A family with this id already exists. Pick a different name.')
  if (error.code === '23503') return new Error('This family is still used by a character or weapon, so it cannot be deleted.')
  if (error.code === '42501') return new Error('You do not have permission. Are you signed in as an admin?')
  return new Error(error.message)
}

const COLUMNS = 'id, name, category, tiers'

/** One page of a single category, optionally narrowed by a name search. Never loads "everything". */
export async function listFamiliesPage(
  client: SupabaseClient,
  { category, search = '', page = 0 }: { category: FamilyCategory; search?: string; page?: number },
): Promise<PageResult<FamilyRow>> {
  let query = client.from(TABLE).select(COLUMNS).eq('category', category)
  const term = search.trim()
  if (term) query = query.ilike('name', `%${escapeLike(term)}%`)
  const { from, to } = pageRange(page)
  const { data, error } = await query.order('name').order('id').range(from, to)
  if (error) throw friendly(error)
  return toPage((data ?? []) as FamilyRow[])
}

/** Every family of one category: for the material selects in the character/weapon forms (a few dozen rows at most). */
export async function listFamiliesByCategory(client: SupabaseClient, category: FamilyCategory): Promise<FamilyRow[]> {
  const { data, error } = await client.from(TABLE).select(COLUMNS).eq('category', category).order('name').limit(1000)
  if (error) throw friendly(error)
  return (data ?? []) as FamilyRow[]
}

/** Only the families a page actually needs (e.g. the ones used by the characters a player picked). */
export async function listFamiliesByIds(client: SupabaseClient, ids: string[]): Promise<FamilyRow[]> {
  if (ids.length === 0) return []
  const { data, error } = await client.from(TABLE).select(COLUMNS).in('id', ids)
  if (error) throw friendly(error)
  return (data ?? []) as FamilyRow[]
}

export interface SaveFamilyInput {
  mode: 'create' | 'edit'
  family: FamilyRow
  /** New icon per tier index (already optimized). Missing/null means "keep what is there". */
  newIcons: (Blob | null | undefined)[]
}

/**
 * Upload any new icons, then save the row. If saving fails, the uploads are removed again
 * so failed attempts don't leave orphan files. Icons that were replaced are deleted after success.
 */
export async function saveFamily(client: SupabaseClient, { mode, family, newIcons }: SaveFamilyInput): Promise<FamilyRow> {
  const uploaded: string[] = []
  const replaced: string[] = []
  let saved: FamilyRow

  try {
    const tiers: FamilyTier[] = []
    for (let i = 0; i < family.tiers.length; i++) {
      const tier = family.tiers[i]
      const blob = newIcons[i]
      if (blob) {
        const path = await uploadImage(client, 'materials', `${family.id}-t${i}`, blob)
        uploaded.push(path)
        if (tier?.icon) replaced.push(tier.icon)
        tiers.push({ name: tier?.name ?? "", icon: path })
      } else {
        tiers.push(tier?.icon ? { name: tier.name, icon: tier.icon } : { name: tier?.name ?? "" })
      }
    }
    saved = { id: family.id, name: family.name, category: family.category, tiers }

    if (mode === 'create') {
      const { error } = await client.from(TABLE).insert(saved)
      if (error) throw friendly(error)
    } else {
      // .select() makes Supabase return the rows it changed, so "0 rows" (blocked by security rules) is detectable
      const { data, error } = await client
        .from(TABLE)
        .update({ name: saved.name, tiers: saved.tiers })
        .eq('id', saved.id)
        .select()
      if (error) throw friendly(error)
      if (!data || data.length === 0) throw new Error('Nothing was updated. Are you signed in as an admin?')
    }
  } catch (error) {
    await removeImages(client, uploaded).catch(() => { })
    throw error
  }

  await removeImages(client, replaced).catch(() => { }) // best effort: a leftover file is harmless
  return saved
}

export async function deleteFamily(client: SupabaseClient, family: FamilyRow): Promise<void> {
  const { data, error } = await client.from(TABLE).delete().eq('id', family.id).select()
  if (error) throw friendly(error)
  if (!data || data.length === 0) throw new Error('Nothing was deleted. Are you signed in as an admin?')
  await removeImages(client, family.tiers.flatMap((t) => (t.icon ? [t.icon] : []))).catch(() => { })
}