import type { SupabaseClient } from '@supabase/supabase-js'
import { CHARACTER_SLOT_COLUMN, CHARACTER_SLOT_FIELDS } from '../domain/gameData'
import type { Element, SlotFamilyMap, WeaponType } from '../domain/gameData'
import { deleteEntity, listEntitiesPage, saveEntity } from './entityApi'
import type { EntityRow } from './entityApi'
import type { PageResult } from './paging'

/** A character as the admin pages work with it (camelCase, families grouped by slot). */
export interface CharacterRecord {
  id: string
  name: string
  element: Element
  weaponType?: WeaponType
  rarity: 4 | 5
  imagePath: string | null
  releaseVersion: string
  families: SlotFamilyMap
}

export function characterToRow(character: CharacterRecord): EntityRow {
  const row: EntityRow = {
    id: character.id,
    name: character.name,
    element: character.element,
    rarity: character.rarity,
    image_path: character.imagePath,
    release_version: character.releaseVersion.trim() || null,
  }
  if (character.weaponType) row.weapon_type = character.weaponType
  for (const { slot } of CHARACTER_SLOT_FIELDS) row[CHARACTER_SLOT_COLUMN[slot]] = character.families[slot] ?? null
  return row
}

export function characterFromRow(row: EntityRow): CharacterRecord {
  const families: SlotFamilyMap = {}
  for (const { slot } of CHARACTER_SLOT_FIELDS) {
    const familyId = row[CHARACTER_SLOT_COLUMN[slot]]
    if (typeof familyId === 'string' && familyId) families[slot] = familyId
  }
  return {
    id: row.id,
    name: String(row.name),
    element: row.element as Element,
    rarity: row.rarity === 4 ? 4 : 5,
    imagePath: row.image_path,
    releaseVersion: typeof row.release_version === 'string' ? row.release_version : '',
    families,
    ...(row.weapon_type ? { weaponType: row.weapon_type as WeaponType } : {}),
  }
}

/** One page of characters of one element (an element must be chosen; there is no "all"). */
export async function listCharacters(
  client: SupabaseClient,
  { element, search, page }: { element: Element; search?: string; page?: number },
): Promise<PageResult<CharacterRecord>> {
  const result = await listEntitiesPage(client, 'characters', { filterColumn: 'element', filterValue: element, search, page })
  return { rows: result.rows.map(characterFromRow), hasMore: result.hasMore }
}

export async function saveCharacter(
  client: SupabaseClient,
  input: { mode: 'create' | 'edit'; character: CharacterRecord; newImage?: Blob | null },
): Promise<CharacterRecord> {
  const saved = await saveEntity(client, {
    table: 'characters',
    mode: input.mode,
    row: characterToRow(input.character),
    newImage: input.newImage,
  })
  return characterFromRow(saved)
}

export const deleteCharacter = (client: SupabaseClient, character: CharacterRecord) =>
  deleteEntity(client, 'characters', characterToRow(character))