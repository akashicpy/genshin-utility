<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useFamilyCache } from '../../composables/useFamilyCache'
import { usePagedList } from '../../composables/usePagedList'
import { listFamiliesPage } from '../../data/familiesApi'
import type { FamilyRow } from '../../data/familiesApi'
import { imageUrl } from '../../data/storage'
import { categoryLabel } from '../../domain/categories'
import type { FamilyCategory } from '../../domain/categories'
import { getSupabase } from '../../lib/supabase'
import BaseButton from '../ui/BaseButton.vue'
import ImageSelect from '../ui/ImageSelect.vue'
import type { ImageOption } from '../ui/ImageSelect.vue'

// A select input for ONE material slot. Its dropdown rows show each family's tier icons next to its name.
// NOTHING is loaded until the dropdown is opened, and then only 50 families of this slot's category at a time
// (type in the dropdown's search box to narrow, "Load more" for the rest).
const model = defineModel<string>({ default: '' })

const props = defineProps<{
  label: string
  category: FamilyCategory
}>()

const emit = defineEmits<{ new: [] }>()

const cache = useFamilyCache()
const open = ref(false)
const search = ref('')

// The paged list's "filter" is the category while open, and empty (= load nothing) while closed
const filter = computed(() => (open.value ? props.category : ''))
const { items, loading, loadingMore, error, hasMore, loadMore } = usePagedList<FamilyRow>({
  filter,
  search,
  fetchPage: async ({ filter: category, search: term, page }) => {
    const result = await listFamiliesPage(getSupabase(), { category: category as FamilyCategory, search: term, page })
    cache.remember(result.rows)
    return result
  },
})

// Every tier's icon, so similar materials can be told apart by sight
const asOption = (family: FamilyRow): ImageOption => ({
  id: family.id,
  label: family.name,
  images: family.tiers.map((tier) => ({ src: imageUrl(tier.icon), alt: tier.name })),
})
const options = computed(() => items.value.map(asOption))

// Show the chosen family in the closed field; fetch just that one if we don't know it yet
watch(model, (id) => void cache.ensure([id]), { immediate: true })
const current = computed<ImageOption | null>(() => {
  if (!model.value) return null
  const family = cache.get(model.value)
  if (family) return asOption(family)
  return { id: model.value, label: cache.hasFailed(model.value) ? model.value : 'Loading…', images: [] }
})
</script>

<template>
  <div class="family-picker">
    <ImageSelect v-model:open="open" v-model:search="search" class="select" :label="label" placeholder="Not set"
      :options="options" :current="current" :selected-ids="model ? [model] : []" searchable clearable :loading="loading"
      :loading-more="loadingMore" :has-more="hasMore" :error="error"
      :empty-text="search.trim() ? 'Nothing matches that search.' : `No ${categoryLabel(category).toLowerCase()} families yet.`"
      :image-size="32" @choose="model = $event" @clear="model = ''" @load-more="loadMore" />
    <BaseButton size="sm" variant="ghost" @click="emit('new')">+ New family</BaseButton>
  </div>
</template>

<style scoped>
.family-picker {
  display: grid;
  gap: 0.25rem;
  justify-items: start;
}

.select {
  width: 100%;
}
</style>