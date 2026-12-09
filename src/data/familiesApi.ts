import type { SupabaseClient } from '@supabase/supabase-js'
import type { FamilyCategory } from '../domain/categories'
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

export async function listFamilies(client: SupabaseClient): Promise<FamilyRow[]> {
  const { data, error } = await client.from(TABLE).select('id, name, category, tiers').order('name')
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
      if (!tier) throw new Error(`Missing tier at index ${i}`)
      if (blob) {
        const path = await uploadImage(client, 'materials', `${family.id}-t${i}`, blob)
        uploaded.push(path)
        if (tier.icon) replaced.push(tier.icon)
        tiers.push({ name: tier.name, icon: path })
      } else {
        tiers.push(tier.icon ? { name: tier.name, icon: tier.icon } : { name: tier.name })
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