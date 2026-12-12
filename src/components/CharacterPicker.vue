<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePagedList } from '../composables/usePagedList'
import { listCharacters } from '../data/charactersApi'
import type { CharacterRecord } from '../data/charactersApi'
import { imageUrl } from '../data/storage'
import { ELEMENTS } from '../domain/gameData'
import type { Element } from '../domain/gameData'
import { getSupabase } from '../lib/supabase'
import BaseSelect from './ui/BaseSelect.vue'
import ImageSelect from './ui/ImageSelect.vue'
import type { ImageOption } from './ui/ImageSelect.vue'

// Players add characters through a select whose dropdown rows show each portrait next to the name.
// Choose an element first (there is no "all"); opening the character dropdown then loads only that
// element's characters, 50 at a time, with a search box inside the dropdown.
const props = withDefaults(defineProps<{ selectedIds?: string[]; single?: boolean; current?: CharacterRecord | null }>(), {
  selectedIds: () => [],
  current: null,
})
const emit = defineEmits<{ toggle: [character: CharacterRecord] }>()

const element = ref('')
const open = ref(false)
const search = ref('')
const elementOptions = ELEMENTS.map((e) => ({ value: e.value, label: e.label }))

// Nothing loads while the dropdown is closed or no element is chosen
const filter = computed(() => (open.value && element.value ? element.value : ''))
const { items, loading, loadingMore, error, hasMore, loadMore } = usePagedList<CharacterRecord>({
  filter,
  search,
  fetchPage: ({ filter: value, search: term, page }) =>
    listCharacters(getSupabase(), { element: value as Element, search: term, page }),
})

const options = computed<ImageOption[]>(() =>
  items.value.map((c) => ({
    id: c.id,
    label: c.name,
    sublabel: `${c.rarity}★`,
    images: [{ src: imageUrl(c.imagePath), alt: c.name }],
  })),
)

function onChoose(id: string) {
  const character = items.value.find((c) => c.id === id)
  if (character) emit('toggle', character)
}
</script>

<template>
  <div class="picker">
    <BaseSelect v-model="element" label="Element" placeholder="Choose an element" :options="elementOptions" />
    <ImageSelect v-model:open="open" v-model:search="search" label="Characters"
      :placeholder="element ? 'Choose characters' : 'Choose an element first'" :options="options"
      :selected-ids="current ? [current.id] : props.selectedIds"
      :current="current ? { id: current.id, label: current.name, images: [{ src: imageUrl(current.imagePath), alt: current.name }] } : null"
      :disabled="!element" :multiple="!single" searchable :loading="loading" :loading-more="loadingMore"
      :has-more="hasMore" :error="error"
      :empty-text="search.trim() ? 'Nothing matches that search.' : 'No characters of this element yet.'"
      :image-size="40" @choose="onChoose" @load-more="loadMore" />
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