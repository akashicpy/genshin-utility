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
import BaseTextInput from '../ui/BaseTextInput.vue'

// Pick one material family for a slot. NOTHING is loaded until the panel is opened, and then only
// 50 families of this slot's category at a time (search to narrow, "Load more" for the rest).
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

// Show the chosen family's name and icons; fetch just that one if we don't know it yet
watch(model, (id) => void cache.ensure([id]), { immediate: true })
const selected = computed(() => cache.get(model.value))
const selectedName = computed(() => {
  if (!model.value) return 'Not set'
  return selected.value?.name ?? (cache.hasFailed(model.value) ? model.value : 'Loading…')
})

function choose(family: FamilyRow) {
  model.value = family.id
  open.value = false
}

function clear() {
  model.value = ''
  open.value = false
}
</script>

<template>
  <div class="picker">
    <span class="label">{{ label }}</span>

    <div class="current">
      <span class="icons">
        <template v-for="(tier, index) in selected?.tiers ?? []" :key="index">
          <img v-if="tier.icon" :src="imageUrl(tier.icon)" :alt="tier.name" :title="tier.name" width="28" height="28"
            loading="lazy" />
        </template>
      </span>
      <span class="value" :class="{ unset: !model }">{{ selectedName }}</span>
      <span class="buttons">
        <BaseButton size="sm" :aria-expanded="open" @click="open = !open">{{ open ? 'Close' : 'Choose' }}</BaseButton>
        <BaseButton v-if="model" size="sm" variant="ghost" @click="clear">Clear</BaseButton>
        <BaseButton size="sm" variant="ghost" @click="emit('new')">+ New family</BaseButton>
      </span>
    </div>

    <!-- Enter inside the search box must not submit the surrounding form -->
    <div v-if="open" class="panel" @keydown.enter.prevent @keydown.esc="open = false">
      <BaseTextInput v-model="search" :label="`Search ${categoryLabel(category).toLowerCase()} families`"
        placeholder="Type to search" />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="loading" class="hint">Loading…</p>
      <p v-else-if="items.length === 0 && !error" class="hint">
        {{ search.trim() ? 'Nothing matches that search.' : `No ${categoryLabel(category).toLowerCase()} families yet.`
        }}
      </p>
      <ul v-else class="options" role="listbox" :aria-label="label">
        <li v-for="family in items" :key="family.id">
          <button type="button" role="option" class="option" :aria-selected="family.id === model"
            @click="choose(family)">
            <span class="icons">
              <template v-for="(tier, index) in family.tiers" :key="index">
                <img v-if="tier.icon" :src="imageUrl(tier.icon)" alt="" width="24" height="24" loading="lazy" />
              </template>
            </span>
            <span>{{ family.name }}</span>
          </button>
        </li>
      </ul>
      <BaseButton v-if="hasMore" size="sm" :disabled="loadingMore" @click="loadMore">
        {{ loadingMore ? 'Loading…' : 'Load more' }}
      </BaseButton>
    </div>
  </div>
</template>

<style scoped>
.picker {
  display: grid;
  gap: 0.3rem;
}

.label {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.current {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.4rem 0.6rem;
}

.value {
  font-weight: 600;
}

.value.unset {
  color: var(--text-muted);
  font-weight: 400;
}

.buttons {
  display: flex;
  gap: 0.25rem;
  margin-left: auto;
  flex-wrap: wrap;
}

.icons {
  display: flex;
  gap: 0.2rem;
}

.icons img {
  object-fit: contain;
}

.panel {
  display: grid;
  gap: 0.5rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.6rem;
}

.options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.25rem;
  max-height: 16rem;
  overflow-y: auto;
}

.option {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--surface-2);
  color: var(--text);
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 0.35rem 0.5rem;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.option:hover,
.option[aria-selected='true'] {
  border-color: var(--accent);
}

.hint {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.error {
  margin: 0;
  color: var(--danger);
  font-size: 0.85rem;
}
</style>