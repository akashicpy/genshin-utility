<script setup lang="ts">
import { computed, ref } from 'vue'
import FamilyForm from '../../components/admin/FamilyForm.vue'
import BaseButton from '../../components/ui/BaseButton.vue'
import BaseCard from '../../components/ui/BaseCard.vue'
import BaseSelect from '../../components/ui/BaseSelect.vue'
import BaseTextInput from '../../components/ui/BaseTextInput.vue'
import { usePagedList } from '../../composables/usePagedList'
import { deleteFamily, listFamiliesPage } from '../../data/familiesApi'
import type { FamilyRow } from '../../data/familiesApi'
import { imageUrl } from '../../data/storage'
import { CATEGORIES } from '../../domain/categories'
import type { FamilyCategory } from '../../domain/categories'
import { getSupabase } from '../../lib/supabase'

// There is no "all categories": nothing is loaded until a category is chosen.
const category = ref('')
const search = ref('')
const categoryOptions = CATEGORIES.map((c) => ({ value: c.value, label: c.label }))

const { items: families, loading, loadingMore, error: listError, hasMore, loadMore } = usePagedList<FamilyRow>({
  filter: category,
  search,
  fetchPage: ({ filter, search: term, page }) =>
    listFamiliesPage(getSupabase(), { category: filter as FamilyCategory, search: term, page }),
})

// What the form is doing: nothing, creating a new family, or editing an existing one
const editing = ref<FamilyRow | 'new' | null>(null)
// Two-step delete: first click asks "Sure?", second click deletes
const confirmingId = ref<string | null>(null)
const actionError = ref('')
const error = computed(() => actionError.value || listError.value)

// Only the loaded rows are known here; the database is the final judge of duplicate ids
const loadedIds = computed(() => families.value.map((f) => f.id))
const byName = (a: FamilyRow, b: FamilyRow) => a.name.localeCompare(b.name)

function onSaved(saved: FamilyRow) {
  editing.value = null
  if (saved.category !== category.value) {
    // Jump to the saved family's category so you can see it
    search.value = ''
    category.value = saved.category
    return
  }
  families.value = [...families.value.filter((f) => f.id !== saved.id), saved].sort(byName)
}

async function onDelete(family: FamilyRow) {
  if (confirmingId.value !== family.id) {
    confirmingId.value = family.id
    return
  }
  actionError.value = ''
  try {
    await deleteFamily(getSupabase(), family)
    families.value = families.value.filter((f) => f.id !== family.id)
  } catch (e) {
    actionError.value = e instanceof Error ? e.message : 'Could not delete.'
  } finally {
    confirmingId.value = null
  }
}
</script>

<template>
  <div class="page">
    <BaseCard v-if="editing" :title="editing === 'new' ? 'New material family' : `Edit ${editing.name}`">
      <!-- :key forces a fresh form when you switch between "new" and different families -->
      <FamilyForm :key="editing === 'new' ? 'new' : editing.id" :family="editing === 'new' ? null : editing"
        :existing-ids="loadedIds" @saved="onSaved" @cancel="editing = null" />
    </BaseCard>

    <BaseCard title="Materials">
      <p class="help">
        Upload each material's icons once here. Characters and weapons then pick from these families,
        so a shared material is never uploaded twice.
      </p>

      <div class="toolbar">
        <BaseSelect v-model="category" label="Category" placeholder="Choose a category" :options="categoryOptions" />
        <BaseTextInput v-model="search" label="Search" placeholder="Search by name" :disabled="!category" />
        <div class="new">
          <BaseButton variant="primary" @click="editing = 'new'">New family</BaseButton>
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="!category" class="muted">Choose a category to see its materials.</p>
      <p v-else-if="loading" class="muted">Loading…</p>
      <p v-else-if="families.length === 0 && !error" class="muted">
        {{ search.trim() ? 'Nothing matches that search.' : 'No families in this category yet. Create the first one.' }}
      </p>

      <template v-else-if="category">
        <ul class="list">
          <li v-for="family in families" :key="family.id" class="item">
            <span class="icons">
              <template v-for="(tier, index) in family.tiers" :key="index">
                <img v-if="tier.icon" :src="imageUrl(tier.icon)" :alt="tier.name" :title="tier.name" width="36"
                  height="36" loading="lazy" />
                <span v-else class="noicon" :title="`${tier.name} (no icon)`">?</span>
              </template>
            </span>
            <span class="name">{{ family.name }}</span>
            <span class="buttons">
              <BaseButton size="sm" @click="editing = family">Edit</BaseButton>
              <BaseButton size="sm" :variant="confirmingId === family.id ? 'danger' : 'ghost'"
                @click="onDelete(family)">
                {{ confirmingId === family.id ? 'Sure?' : 'Delete' }}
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

.help,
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
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.75rem;
  background: var(--surface-2);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
}

.icons {
  display: flex;
  gap: 0.25rem;
}

.icons img {
  object-fit: contain;
}

.noicon {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 1px dashed var(--border);
  border-radius: 6px;
  color: var(--text-muted);
}

.name {
  font-weight: 600;
}

.buttons {
  display: flex;
  gap: 0.35rem;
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