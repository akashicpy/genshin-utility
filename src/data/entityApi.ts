import type { SupabaseClient } from '@supabase/supabase-js'
import { escapeLike, pageRange, toPage } from './paging'
import type { PageResult } from './paging'
import { removeImages, uploadImage } from './storage'

/** Characters and weapons share the same save/delete flow: one image plus a row of columns. */
export type EntityTable = 'characters' | 'weapons'

export interface EntityRow {
  id: string
  image_path: string | null
  [column: string]: unknown
}

function friendly(error: { code?: string; message: string }, table: EntityTable): Error {
  const noun = table === 'characters' ? 'character' : 'weapon'
  if (error.code === '23505') return new Error(`A ${noun} with this id already exists. Pick a different name.`)
  if (error.code === '23503') return new Error('One of the selected materials no longer exists. Reload the page and try again.')
  if (error.code === '42501') return new Error('You do not have permission. Are you signed in as an admin?')
  return new Error(error.message)
}

/** One page of characters or weapons for a chosen filter (element / weapon type), optionally searched by name. */
export async function listEntitiesPage(
  client: SupabaseClient,
  table: EntityTable,
  { filterColumn, filterValue, search = '', page = 0 }: { filterColumn: string; filterValue: string; search?: string; page?: number },
): Promise<PageResult<EntityRow>> {
  let query = client.from(table).select('*').eq(filterColumn, filterValue)
  const term = search.trim()
  if (term) query = query.ilike('name', `%${escapeLike(term)}%`)
  const { from, to } = pageRange(page)
  const { data, error } = await query.order('name').order('id').range(from, to)
  if (error) throw friendly(error, table)
  return toPage((data ?? []) as EntityRow[])
}

export interface SaveEntityInput {
  table: EntityTable
  mode: 'create' | 'edit'
  row: EntityRow
  /** A freshly picked, already-shrunk image. Missing/null keeps the current one. */
  newImage?: Blob | null
}

/**
 * Upload the new image (if any), save the row, and tidy up: a failed save removes the upload again,
 * and a successful replacement deletes the old file.
 */
export async function saveEntity(client: SupabaseClient, { table, mode, row, newImage }: SaveEntityInput): Promise<EntityRow> {
  const previousPath = row.image_path
  let uploadedPath: string | null = null
  const toSave: EntityRow = { ...row }

  try {
    if (newImage) {
      uploadedPath = await uploadImage(client, table, row.id, newImage)
      toSave.image_path = uploadedPath
    }
    if (mode === 'create') {
      const { error } = await client.from(table).insert(toSave)
      if (error) throw friendly(error, table)
    } else {
      const { id, ...patch } = toSave
      // .select() returns the changed rows, so "0 rows" (blocked by security rules) is detectable
      const { data, error } = await client.from(table).update(patch).eq('id', id).select()
      if (error) throw friendly(error, table)
      if (!data || data.length === 0) throw new Error('Nothing was updated. Are you signed in as an admin?')
    }
  } catch (error) {
    if (uploadedPath) await removeImages(client, [uploadedPath]).catch(() => { })
    throw error
  }

  if (uploadedPath && previousPath) await removeImages(client, [previousPath]).catch(() => { })
  return toSave
}

export async function deleteEntity(client: SupabaseClient, table: EntityTable, row: EntityRow): Promise<void> {
  const { data, error } = await client.from(table).delete().eq('id', row.id).select()
  if (error) throw friendly(error, table)
  if (!data || data.length === 0) throw new Error('Nothing was deleted. Are you signed in as an admin?')
  if (row.image_path) await removeImages(client, [row.image_path]).catch(() => { })
}