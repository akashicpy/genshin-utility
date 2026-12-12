<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePagedList } from '../composables/usePagedList'
import { imageUrl } from '../data/storage'
import { listWeapons } from '../data/weaponsApi'
import type { WeaponRecord } from '../data/weaponsApi'
import { WEAPON_TYPES } from '../domain/gameData'
import type { WeaponType } from '../domain/gameData'
import { getSupabase } from '../lib/supabase'
import BaseSelect from './ui/BaseSelect.vue'
import ImageSelect from './ui/ImageSelect.vue'
import type { ImageOption } from './ui/ImageSelect.vue'

// Players pick ANY weapon they want to prefarm through a select whose dropdown rows show each weapon's
// picture next to its name. Choose a weapon type first (no "all"); opening the dropdown then loads only
// that type's weapons, 50 at a time, with a search box inside it.
const props = defineProps<{ selected?: WeaponRecord | null; type?: string }>()
const emit = defineEmits<{ select: [weapon: WeaponRecord] }>()

const weaponType = ref<string>(props.type ?? '')
const open = ref(false)
const search = ref('')
const typeOptions = WEAPON_TYPES.map((t) => ({ value: t.value, label: t.label }))

const filter = computed(() => (open.value && weaponType.value ? weaponType.value : ''))
const { items, loading, loadingMore, error, hasMore, loadMore } = usePagedList<WeaponRecord>({
  filter,
  search,
  fetchPage: ({ filter: value, search: term, page }) =>
    listWeapons(getSupabase(), { weaponType: value as WeaponType, search: term, page }),
})

const asOption = (w: WeaponRecord): ImageOption => ({
  id: w.id,
  label: w.name,
  sublabel: `${w.rarity}★`,
  images: [{ src: imageUrl(w.imagePath), alt: w.name }],
})
const options = computed(() => items.value.map(asOption))
const current = computed(() => (props.selected ? asOption(props.selected) : null))

function onChoose(id: string) {
  const weapon = items.value.find((w) => w.id === id)
  if (weapon) emit('select', weapon)
}
</script>

<template>
  <div class="picker">
    <BaseSelect v-if="!type" v-model="weaponType" label="Weapon type" placeholder="Choose a weapon type"
      :options="typeOptions" />
    <ImageSelect v-model:open="open" v-model:search="search" label="Weapon"
      :placeholder="weaponType ? 'Choose a weapon' : 'Choose a weapon type first'" :options="options" :current="current"
      :selected-ids="selected ? [selected.id] : []" :disabled="!weaponType" searchable :loading="loading"
      :loading-more="loadingMore" :has-more="hasMore" :error="error"
      :empty-text="search.trim() ? 'Nothing matches that search.' : 'No weapons of this type yet.'" :image-size="40"
      @choose="onChoose" @load-more="loadMore" />
  </div>
</template>

<style scoped>
.picker {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  align-items: start;
}
</style>