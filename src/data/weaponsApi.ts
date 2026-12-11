import type { SupabaseClient } from '@supabase/supabase-js'
import { WEAPON_SLOT_COLUMN, WEAPON_SLOT_FIELDS } from '../domain/gameData'
import type { SlotFamilyMap, WeaponType } from '../domain/gameData'
import { deleteEntity, listEntitiesPage, saveEntity } from './entityApi'
import type { EntityRow } from './entityApi'
import type { PageResult } from './paging'

export interface WeaponRecord {
  id: string
  name: string
  rarity: 3 | 4 | 5
  weaponType: WeaponType
  imagePath: string | null
  families: SlotFamilyMap
}

export function weaponToRow(weapon: WeaponRecord): EntityRow {
  const row: EntityRow = {
    id: weapon.id,
    name: weapon.name,
    rarity: weapon.rarity,
    weapon_type: weapon.weaponType,
    image_path: weapon.imagePath,
  }
  for (const { slot } of WEAPON_SLOT_FIELDS) row[WEAPON_SLOT_COLUMN[slot]] = weapon.families[slot] ?? null
  return row
}

export function weaponFromRow(row: EntityRow): WeaponRecord {
  const families: SlotFamilyMap = {}
  for (const { slot } of WEAPON_SLOT_FIELDS) {
    const familyId = row[WEAPON_SLOT_COLUMN[slot]]
    if (typeof familyId === 'string' && familyId) families[slot] = familyId
  }
  return {
    id: row.id,
    name: String(row.name),
    rarity: row.rarity === 3 ? 3 : row.rarity === 4 ? 4 : 5,
    weaponType: row.weapon_type as WeaponType,
    imagePath: row.image_path,
    families,
  }
}

/** One page of weapons of one type (a type must be chosen; there is no "all"). */
export async function listWeapons(
  client: SupabaseClient,
  { weaponType, search, page }: { weaponType: WeaponType; search?: string; page?: number },
): Promise<PageResult<WeaponRecord>> {
  const result = await listEntitiesPage(client, 'weapons', { filterColumn: 'weapon_type', filterValue: weaponType, search, page })
  return { rows: result.rows.map(weaponFromRow), hasMore: result.hasMore }
}

export async function saveWeapon(
  client: SupabaseClient,
  input: { mode: 'create' | 'edit'; weapon: WeaponRecord; newImage?: Blob | null },
): Promise<WeaponRecord> {
  const saved = await saveEntity(client, {
    table: 'weapons',
    mode: input.mode,
    row: weaponToRow(input.weapon),
    newImage: input.newImage,
  })
  return weaponFromRow(saved)
}

export const deleteWeapon = (client: SupabaseClient, weapon: WeaponRecord) => deleteEntity(client, 'weapons', weaponToRow(weapon))