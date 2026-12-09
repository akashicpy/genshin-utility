<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CATEGORIES, tierCountFor, tierLabel } from '../../domain/categories'
import type { FamilyCategory } from '../../domain/categories'
import { saveFamily } from '../../data/familiesApi'
import type { FamilyRow } from '../../data/familiesApi'
import { imageUrl } from '../../data/storage'
import { ICON_SIZE, optimizeImage } from '../../lib/imageOptimizer'
import { getSupabase } from '../../lib/supabase'
import { slugify } from '../../lib/slug'
import BaseButton from '../ui/BaseButton.vue'
import BaseSelect from '../ui/BaseSelect.vue'
import BaseTextInput from '../ui/BaseTextInput.vue'

const props = defineProps<{
  /** Pass a family to edit it; leave out to create a new one. */
  family?: FamilyRow | null
  /** Ids already in use, to catch duplicates before asking the database. */
  existingIds: string[]
}>()

const emit = defineEmits<{
  saved: [family: FamilyRow]
  cancel: []
}>()

const isEdit = computed(() => Boolean(props.family))

const name = ref(props.family?.name ?? '')
const category = ref<FamilyCategory | ''>(props.family?.category ?? '')
const tierNames = ref<string[]>(props.family?.tiers.map((t) => t.name) ?? [])
// Per tier: the freshly picked (already shrunk) image, its preview URL and a size label
const pending = ref<(Blob | null)[]>([])
const previews = ref<(string | null)[]>([])
const sizeLabels = ref<string[]>([])

const busy = ref(false)
const error = ref('')

const categoryOptions = CATEGORIES.map((c) => ({ value: c.value, label: c.label }))
const tierCount = computed(() => (category.value ? tierCountFor(category.value) : 0))
const tierIndexes = computed(() => Array.from({ length: tierCount.value }, (_, i) => i))

// BaseSelect works with plain strings; this adapter converts to/from our FamilyCategory type
const categoryModel = computed({
  get: () => category.value as string,
  set: (value: string) => {
    category.value = value as FamilyCategory
  },
})

// When the category changes (creating only), resize the tier rows to match: gems 4, books 3, ...
watch(category, (value) => {
  if (isEdit.value || !value) return
  const count = tierCountFor(value)
  tierNames.value = Array.from({ length: count }, (_, i) => tierNames.value[i] ?? '')
  pending.value = Array.from({ length: count }, (_, i) => pending.value[i] ?? null)
  previews.value = Array.from({ length: count }, (_, i) => previews.value[i] ?? null)
  sizeLabels.value = Array.from({ length: count }, (_, i) => sizeLabels.value[i] ?? '')
})

const id = computed(() => props.family?.id ?? slugify(name.value))

const problems = computed(() => {
  const list: string[] = []
  if (!name.value.trim()) list.push('Enter a name.')
  else if (!id.value) list.push('The name needs at least one letter or number.')
  else if (!isEdit.value && props.existingIds.includes(id.value)) list.push(`A family with the id "${id.value}" already exists.`)
  if (!category.value) list.push('Choose a category.')
  else if (tierNames.value.slice(0, tierCount.value).some((n) => !n.trim())) list.push('Give every tier a name.')
  return list
})

function iconSrc(index: number): string {
  return previews.value[index] ?? imageUrl(props.family?.tiers[index]?.icon)
}

async function onPick(index: number, event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  error.value = ''
  try {
    const blob = await optimizeImage(file, ICON_SIZE)
    pending.value[index] = blob
    previews.value[index] = URL.createObjectURL(blob)
    sizeLabels.value[index] = `${(blob.size / 1024).toFixed(1)} KB WebP`
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not read that image.'
  }
}

async function onSubmit() {
  if (problems.value.length > 0 || !category.value) return
  busy.value = true
  error.value = ''
  try {
    const saved = await saveFamily(getSupabase(), {
      mode: isEdit.value ? 'edit' : 'create',
      family: {
        id: id.value,
        name: name.value.trim(),
        category: category.value,
        tiers: tierNames.value.slice(0, tierCount.value).map((tierName, i) => ({
          name: tierName.trim(),
          ...(props.family?.tiers[i]?.icon ? { icon: props.family.tiers[i].icon } : {}),
        })),
      },
      newIcons: pending.value,
    })
    emit('saved', saved)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not save.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="form" @submit.prevent="onSubmit">
    <div class="top">
      <BaseTextInput v-model="name" label="Family name" placeholder="e.g. Vajrada Amethyst" />
      <BaseSelect v-model="categoryModel" label="Category" placeholder="Choose a category" :options="categoryOptions"
        :disabled="isEdit" />
    </div>
    <p v-if="!isEdit && id" class="id">Id: <code>{{ id }}</code></p>

    <div v-if="tierCount > 0" class="tiers">
      <div v-for="index in tierIndexes" :key="index" class="tier">
        <span class="icon">
          <img v-if="iconSrc(index)" :src="iconSrc(index)" alt="" width="48" height="48" />
          <span v-else class="empty">No icon</span>
        </span>
        <BaseTextInput v-model="tierNames[index]" :label="`Tier ${index + 1}`"
          :placeholder="tierLabel(category || 'other', index)" />
        <label class="file">
          <span>{{ previews[index] ? 'Replace icon' : family?.tiers[index]?.icon ? 'Change icon' : 'Choose icon'
            }}</span>
          <input type="file" accept="image/*" :aria-label="`Icon for tier ${index + 1}`"
            @change="onPick(index, $event)" />
          <small v-if="sizeLabels[index]">{{ sizeLabels[index] }}</small>
        </label>
      </div>
    </div>

    <ul v-if="problems.length" class="problems">
      <li v-for="problem in problems" :key="problem">{{ problem }}</li>
    </ul>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="actions">
      <BaseButton type="submit" variant="primary" :disabled="busy || problems.length > 0">
        {{ busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create family' }}
      </BaseButton>
      <BaseButton :disabled="busy" @click="emit('cancel')">Cancel</BaseButton>
    </div>
  </form>
</template>

<style scoped>
.form {
  display: grid;
  gap: 1rem;
}

.top {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}

.id {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.85rem;
}

code {
  background: var(--surface-2);
  padding: 0.05rem 0.35rem;
  border-radius: 4px;
}

.tiers {
  display: grid;
  gap: 0.75rem;
}

.tier {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.5rem 0.75rem;
  align-items: end;
  background: var(--surface-2);
  border-radius: 8px;
  padding: 0.6rem 0.75rem;
}

.icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border: 1px dashed var(--border);
  border-radius: 8px;
  overflow: hidden;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.icon img {
  object-fit: contain;
}

.file {
  grid-column: 1 / -1;
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.file small {
  color: var(--success);
}

.problems {
  margin: 0;
  padding-left: 1.1rem;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.error {
  margin: 0;
  color: var(--danger);
}

.actions {
  display: flex;
  gap: 0.5rem;
}
</style>