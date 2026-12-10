import type { SupabaseClient } from '@supabase/supabase-js'
import { CHARACTER_SLOT_COLUMN, CHARACTER_SLOT_FIELDS } from '../domain/gameData'
import type { Element, SlotFamilyMap } from '../domain/gameData'
import { deleteEntity, listEntities, saveEntity } from './entityApi'
import type { EntityRow } from './entityApi'

/** A character as the admin pages work with it (camelCase, families grouped by slot). */
export interface CharacterRecord {
  id: string
  name: string
  element: Element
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
  }
}

export async function listCharacters(client: SupabaseClient): Promise<CharacterRecord[]> {
  return (await listEntities(client, 'characters')).map(characterFromRow)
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