<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import FamilyForm from '../../components/admin/FamilyForm.vue'
import BaseButton from '../../components/ui/BaseButton.vue'
import BaseCard from '../../components/ui/BaseCard.vue'
import BaseChip from '../../components/ui/BaseChip.vue'
import BaseSelect from '../../components/ui/BaseSelect.vue'
import BaseTextInput from '../../components/ui/BaseTextInput.vue'
import { deleteFamily, listFamilies } from '../../data/familiesApi.ts'
import type { FamilyRow } from '../../data/familiesApi.ts'
import { imageUrl } from '../../data/storage.ts'
import { CATEGORIES, categoryLabel } from '../../domain/categories.ts'
import { getSupabase } from '../../lib/supabase.ts'

const families = ref<FamilyRow[]>([])
const loading = ref(true)
const error = ref('')

// What the form is doing: nothing, creating a new family, or editing an existing one
const editing = ref<FamilyRow | 'new' | null>(null)
// Two-step delete: first click asks "Sure?", second click deletes
const confirmingId = ref<string | null>(null)

const search = ref('')
const categoryFilter = ref('')
const filterOptions = [{ value: '', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c.value, label: c.label }))]

const visible = computed(() => {
  const term = search.value.trim().toLowerCase()
  return families.value.filter(
    (f) => (!categoryFilter.value || f.category === categoryFilter.value) && (!term || f.name.toLowerCase().includes(term)),
  )
})
const existingIds = computed(() => families.value.map((f) => f.id))

const byName = (a: FamilyRow, b: FamilyRow) => a.name.localeCompare(b.name)

onMounted(async () => {
  try {
    families.value = await listFamilies(getSupabase())
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not load materials.'
  } finally {
    loading.value = false
  }
})

function onSaved(saved: FamilyRow) {
  families.value = [...families.value.filter((f) => f.id !== saved.id), saved].sort(byName)
  editing.value = null
}

async function onDelete(family: FamilyRow) {
  if (confirmingId.value !== family.id) {
    confirmingId.value = family.id
    return
  }
  error.value = ''
  try {
    await deleteFamily(getSupabase(), family)
    families.value = families.value.filter((f) => f.id !== family.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not delete.'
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
        :existing-ids="existingIds" @saved="onSaved" @cancel="editing = null" />
    </BaseCard>

    <BaseCard title="Materials">
      <p class="help">
        Upload each material's icons once here. Characters and weapons then pick from these families,
        so a shared material is never uploaded twice.
      </p>

      <div class="toolbar">
        <BaseTextInput v-model="search" label="Search" placeholder="Search by name" />
        <BaseSelect v-model="categoryFilter" label="Category" :options="filterOptions" />
        <div class="new">
          <BaseButton variant="primary" @click="editing = 'new'">New family</BaseButton>
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="loading" class="muted">Loading…</p>
      <p v-else-if="visible.length === 0" class="muted">
        {{ families.length === 0 ? 'No material families yet. Create the first one.' : 'Nothing matches that search.' }}
      </p>

      <ul v-else class="list">
        <li v-for="family in visible" :key="family.id" class="item">
          <span class="icons">
            <template v-for="(tier, index) in family.tiers" :key="index">
              <img v-if="tier.icon" :src="imageUrl(tier.icon)" :alt="tier.name" :title="tier.name" width="36"
                height="36" loading="lazy" />
              <span v-else class="noicon" :title="`${tier.name} (no icon)`">?</span>
            </template>
          </span>
          <span class="name">{{ family.name }}</span>
          <BaseChip>{{ categoryLabel(family.category) }}</BaseChip>
          <span class="buttons">
            <BaseButton size="sm" @click="editing = family">Edit</BaseButton>
            <BaseButton size="sm" :variant="confirmingId === family.id ? 'danger' : 'ghost'" @click="onDelete(family)">
              {{ confirmingId === family.id ? 'Sure?' : 'Delete' }}
            </BaseButton>
          </span>
        </li>
      </ul>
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
  grid-template-columns: auto 1fr auto auto;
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

@media (max-width: 560px) {
  .item {
    grid-template-columns: auto 1fr;
  }
}
</style>