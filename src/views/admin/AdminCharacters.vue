<script setup lang="ts">
import { computed, ref } from 'vue'
import CharacterForm from '../../components/admin/CharacterForm.vue'
import FamilyForm from '../../components/admin/FamilyForm.vue'
import BaseButton from '../../components/ui/BaseButton.vue'
import BaseCard from '../../components/ui/BaseCard.vue'
import BaseChip from '../../components/ui/BaseChip.vue'
import BaseSelect from '../../components/ui/BaseSelect.vue'
import BaseTextInput from '../../components/ui/BaseTextInput.vue'
import { useFamilyCache } from '../../composables/useFamilyCache'
import { usePagedList } from '../../composables/usePagedList'
import { deleteCharacter, listCharacters } from '../../data/charactersApi'
import type { CharacterRecord } from '../../data/charactersApi'
import type { FamilyRow } from '../../data/familiesApi'
import { imageUrl } from '../../data/storage'
import { SLOT_CATEGORY } from '../../domain/categories'
import { ELEMENTS } from '../../domain/gameData'
import type { CharacterSlot, Element } from '../../domain/gameData'
import { getSupabase } from '../../lib/supabase'

// There is no "all elements": nothing is loaded until an element is chosen.
const element = ref('')
const search = ref('')
const elementOptions = ELEMENTS.map((e) => ({ value: e.value, label: e.label }))

const { items: characters, loading, loadingMore, error: listError, hasMore, loadMore } = usePagedList<CharacterRecord>({
  filter: element,
  search,
  fetchPage: ({ filter, search: term, page }) =>
    listCharacters(getSupabase(), { element: filter as Element, search: term, page }),
})

const cache = useFamilyCache()

const editing = ref<CharacterRecord | 'new' | null>(null)
// Set while the "+ New family" shortcut is open: which slot asked for it
const creatingFor = ref<CharacterSlot | null>(null)
// Template ref to the form, so we can select a freshly created family for the user
const form = ref<InstanceType<typeof CharacterForm> | null>(null)
const confirmingId = ref<string | null>(null)
const actionError = ref('')
const error = computed(() => actionError.value || listError.value)

const loadedIds = computed(() => characters.value.map((c) => c.id))
const elementLabel = (value: string) => ELEMENTS.find((e) => e.value === value)?.label ?? value
const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name)

function openForm(target: CharacterRecord | 'new') {
  creatingFor.value = null
  editing.value = target
}

function closeForm() {
  creatingFor.value = null
  editing.value = null
}

function onSaved(saved: CharacterRecord) {
  closeForm()
  if (saved.element !== element.value) {
    // Jump to the saved character's element so you can see it
    search.value = ''
    element.value = saved.element
    return
  }
  characters.value = [...characters.value.filter((c) => c.id !== saved.id), saved].sort(byName)
}

function onFamilySaved(family: FamilyRow) {
  cache.remember([family]) // so the picker can show it without another request
  if (creatingFor.value) form.value?.setFamily(creatingFor.value, family.id)
  creatingFor.value = null
}

async function onDelete(character: CharacterRecord) {
  if (confirmingId.value !== character.id) {
    confirmingId.value = character.id
    return
  }
  actionError.value = ''
  try {
    await deleteCharacter(getSupabase(), character)
    characters.value = characters.value.filter((c) => c.id !== character.id)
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

    <BaseCard v-if="editing" :title="editing === 'new' ? 'New character' : `Edit ${editing.name}`">
      <CharacterForm :key="editing === 'new' ? 'new' : editing.id" ref="form"
        :character="editing === 'new' ? null : editing" :existing-ids="loadedIds" @saved="onSaved" @cancel="closeForm"
        @new-family="creatingFor = $event" />
    </BaseCard>

    <BaseCard title="Characters">
      <div class="toolbar">
        <BaseSelect v-model="element" label="Element" placeholder="Choose an element" :options="elementOptions" />
        <BaseTextInput v-model="search" label="Search" placeholder="Search by name" :disabled="!element" />
        <div class="new">
          <BaseButton variant="primary" @click="openForm('new')">New character</BaseButton>
        </div>
      </div>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="!element" class="muted">Choose an element to see its characters.</p>
      <p v-else-if="loading" class="muted">Loading…</p>
      <p v-else-if="characters.length === 0 && !error" class="muted">
        {{ search.trim() ? 'Nothing matches that search.' : 'No characters of this element yet. Create the first one.'
        }}
      </p>

      <template v-else-if="element">
        <ul class="list">
          <li v-for="character in characters" :key="character.id" class="item">
            <span class="thumb">
              <img v-if="character.imagePath" :src="imageUrl(character.imagePath)" :alt="character.name" width="48"
                height="48" loading="lazy" />
            </span>
            <span class="name">{{ character.name }}</span>
            <span class="chips">
              <BaseChip>{{ elementLabel(character.element) }}</BaseChip>
              <BaseChip :tone="character.rarity === 5 ? 'accent' : 'neutral'">{{ character.rarity }}★</BaseChip>
              <BaseChip v-if="character.releaseVersion">v{{ character.releaseVersion }}</BaseChip>
            </span>
            <span class="buttons">
              <BaseButton size="sm" @click="openForm(character)">Edit</BaseButton>
              <BaseButton size="sm" :variant="confirmingId === character.id ? 'danger' : 'ghost'"
                @click="onDelete(character)">
                {{ confirmingId === character.id ? 'Sure?' : 'Delete' }}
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