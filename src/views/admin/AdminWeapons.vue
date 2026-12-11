<script setup lang="ts">
import { computed, ref } from 'vue'
import WeaponForm from '../../components/admin/WeaponForm.vue'
import FamilyForm from '../../components/admin/FamilyForm.vue'
import BaseButton from '../../components/ui/BaseButton.vue'
import BaseCard from '../../components/ui/BaseCard.vue'
import BaseChip from '../../components/ui/BaseChip.vue'
import BaseSelect from '../../components/ui/BaseSelect.vue'
import BaseTextInput from '../../components/ui/BaseTextInput.vue'
import { useFamilyCache } from '../../composables/useFamilyCache'
import { usePagedList } from '../../composables/usePagedList'
import { deleteWeapon, listWeapons } from '../../data/weaponsApi'
import type { WeaponRecord } from '../../data/weaponsApi'
import type { FamilyRow } from '../../data/familiesApi'
import { imageUrl } from '../../data/storage'
import { SLOT_CATEGORY } from '../../domain/categories'
import { WEAPON_TYPES } from '../../domain/gameData'
import type { WeaponSlot, WeaponType } from '../../domain/gameData'
import { getSupabase } from '../../lib/supabase'

// There is no "all types": nothing is loaded until a weapon type is chosen.
const weaponType = ref('')
const search = ref('')
const typeOptions = WEAPON_TYPES.map((t) => ({ value: t.value, label: t.label }))

const { items: weapons, loading, loadingMore, error: listError, hasMore, loadMore } = usePagedList<WeaponRecord>({
  filter: weaponType,
  search,
  fetchPage: ({ filter, search: term, page }) =>
    listWeapons(getSupabase(), { weaponType: filter as WeaponType, search: term, page }),
})

const cache = useFamilyCache()

const editing = ref<WeaponRecord | 'new' | null>(null)
// Set while the "+ New family" shortcut is open: which slot asked for it
const creatingFor = ref<WeaponSlot | null>(null)
// Template ref to the form, so we can select a freshly created family for the user
const form = ref<InstanceType<typeof WeaponForm> | null>(null)
const confirmingId = ref<string | null>(null)
const actionError = ref('')
const error = computed(() => actionError.value || listError.value)

const loadedIds = computed(() => weapons.value.map((c) => c.id))
const typeLabel = (value: string) => WEAPON_TYPES.find((t) => t.value === value)?.label ?? value
const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name)

function openForm(target: WeaponRecord | 'new') {
  creatingFor.value = null
  editing.value = target
}

function closeForm() {
  creatingFor.value = null
  editing.value = null
}

function onSaved(saved: WeaponRecord) {
  closeForm()
  if (saved.weaponType !== weaponType.value) {
    // Jump to the saved weapon's type so you can see it
    search.value = ''
    weaponType.value = saved.weaponType
    return
  }
  weapons.value = [...weapons.value.filter((c) => c.id !== saved.id), saved].sort(byName)
}

function onFamilySaved(family: FamilyRow) {
  cache.remember([family]) // so the picker can show it without another request
  if (creatingFor.value) form.value?.setFamily(creatingFor.value, family.id)
  creatingFor.value = null
}

async function onDelete(weapon: WeaponRecord) {
  if (confirmingId.value !== weapon.id) {
    confirmingId.value = weapon.id
    return
  }
  actionError.value = ''
  try {
    await deleteWeapon(getSupabase(), weapon)
    weapons.value = weapons.value.filter((c) => c.id !== weapon.id)
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not delete.'
  } finally {
    confirmingId.value = null
  }
}
</script>

<template>
  <div class="page">
    <BaseCard v-if="creatingFor" title="New material family">
      <!-- The category is fixed by the slot that asked for it, so the family will fit that slot -->
      <FamilyForm :key="creatingFor" :existing-ids="[]" :preset-category="SLOT_CATEGORY[creatingFor]"
        @saved="onFamilySaved" @cancel="creatingFor = null" />
    </BaseCard>

    <BaseCard v-if="editing" :title="editing === 'new' ? 'New weapon' : `Edit ${editing.name}`">
      <WeaponForm :key="editing === 'new' ? 'new' : editing.id" ref="form" :weapon="editing === 'new' ? null : editing"
        :existing-ids="loadedIds" @saved="onSaved" @cancel="closeForm" @new-family="creatingFor = $event" />
    </BaseCard>

    <BaseCard title="Weapons">
      <div class="toolbar">
        <BaseSelect v-model="weaponType" label="Type" placeholder="Choose a weapon type" :options="typeOptions" />
        <BaseTextInput v-model="search" label="Search" placeholder="Search by name" :disabled="!weaponType" />
        <div class="new">
          <BaseButton variant="primary" @click="openForm('new')">New weapon</BaseButton>
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="!weaponType" class="muted">Choose a weapon type to see its weapons.</p>
      <p v-else-if="loading" class="muted">Loading…</p>
      <p v-else-if="weapons.length === 0 && !error" class="muted">
        {{ search.trim() ? 'Nothing matches that search.' : 'No weapons of this type yet. Create the first one.' }}
      </p>

      <template v-else-if="weaponType">
        <ul class="list">
          <li v-for="weapon in weapons" :key="weapon.id" class="item">
            <span class="thumb">
              <img v-if="weapon.imagePath" :src="imageUrl(weapon.imagePath)" :alt="weapon.name" width="48" height="48"
                loading="lazy" />
            </span>
            <span class="name">{{ weapon.name }}</span>
            <span class="chips">
              <BaseChip>{{ typeLabel(weapon.weaponType) }}</BaseChip>
              <BaseChip :tone="weapon.rarity === 5 ? 'accent' : 'neutral'">{{ weapon.rarity }}★</BaseChip>
            </span>
            <span class="buttons">
              <BaseButton size="sm" @click="openForm(weapon)">Edit</BaseButton>
              <BaseButton size="sm" :variant="confirmingId === weapon.id ? 'danger' : 'ghost'"
                @click="onDelete(weapon)">
                {{ confirmingId === weapon.id ? 'Sure?' : 'Delete' }}
              </BaseButton>
            </span>
          </li>
        </ul>
        <div v-if="hasMore" class="more">
          <BaseButton :disabled="loadingMore" @click="loadMore">{{ loadingMore ? 'Loading…' : 'Load more' }}
          </BaseButton>
        </div>
      </template>
    </BaseCard>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: 1rem;
}

.muted {
  color: var(--text-muted);
  margin: 0 0 0.75rem;
}

.toolbar {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  align-items: end;
  margin-bottom: 1rem;
}

.new {
  display: flex;
}

.error {
  color: var(--danger);
  margin: 0 0 0.75rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.4rem;
}

.item {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  align-items: center;
  gap: 0.75rem;
  background: var(--surface-2);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
}

.thumb {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  background: var(--surface);
  overflow: hidden;
  display: grid;
  place-items: center;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.name {
  font-weight: 600;
}

.chips,
.buttons {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.more {
  margin-top: 0.75rem;
}

@media (max-width: 560px) {
  .item {
    grid-template-columns: auto 1fr;
  }
}
</style>