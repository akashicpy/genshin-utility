<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CharacterPicker from '../components/CharacterPicker.vue'
import BaseButton from '../components/ui/BaseButton.vue'
import { usePlayerData } from '../composables/usePlayerData'
import { useSavedCatalog } from '../composables/useSavedCatalog'
import type { CharacterRecord } from '../data/charactersApi'
import { imageUrl } from '../data/storage'
import { planSections, progressPercent } from '../domain/progress'

const router = useRouter()
const { data, selectedIds, addCharacter, removeCharacter, exportJson, importJson } = usePlayerData()
const { characters, weapons, familiesFor, error } = useSavedCatalog()

const picked = ref<CharacterRecord | null>(null)
const sure = ref('')
const message = ref('')

function create() {
  if (!picked.value) return
  characters.set(picked.value.id, picked.value)
  addCharacter(picked.value.id)
  void router.push(`/character/${picked.value.id}`)
}

function percent(id: string) {
  const character = characters.get(id)
  const plan = data.value.plans[id]
  if (!character || !plan) return 0
  const weapon = (plan.weaponId && weapons.get(plan.weaponId)) || undefined
  const sections = planSections(id, plan, character.families, weapon, familiesFor(character.families, weapon?.families ?? {}))
  return progressPercent(Object.values(sections), data.value.had)
}

function remove(id: string) {
  if (sure.value !== id) return void (sure.value = id)
  removeCharacter(id)
}

function download() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }))
  link.download = 'prefarm-data.json'
  link.click()
  URL.revokeObjectURL(link.href)
}

async function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !window.confirm('Replace your saved characters with this file?')) return void (input.value = '')
  message.value = importJson(await file.text()) ? 'Imported.' : 'That file could not be read.'
  input.value = ''
}
</script>

<template>
  <div class="home">
    <div class="add">
      <CharacterPicker single :current="picked" @toggle="picked = $event" />
      <BaseButton variant="primary" :disabled="!picked" @click="create">Create prefarm</BaseButton>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="!selectedIds.length">No prefarms yet. Choose a character above to start one.</p>
    <ul class="cards">
      <li v-for="id in selectedIds" :key="id">
        <RouterLink :to="`/character/${id}`" class="card">
          <img v-if="characters.get(id)?.imagePath" :src="imageUrl(characters.get(id)!.imagePath)" alt="" />
          <span class="info">
            <strong>{{ characters.get(id)?.name ?? (characters.get(id) === null ? 'No longer available' : 'Loading…')
              }}</strong>
            <progress :value="percent(id)" max="100" />
            <span>{{ percent(id) }}%</span>
          </span>
        </RouterLink>
        <BaseButton class="x" size="sm" :variant="sure === id ? 'danger' : 'ghost'" aria-label="Delete"
          @click="remove(id)" @blur="sure = ''">{{ sure === id ? 'Sure?' : '✕' }}</BaseButton>
      </li>
    </ul>
    <div class="sync">
      <BaseButton @click="download">Export data</BaseButton>
      <label>Import data <input type="file" accept="application/json,.json" @change="upload" /></label>
      <span role="status">{{ message }}</span>
    </div>
  </div>
</template>

<style scoped>
.home {
  display: grid;
  gap: 1.25rem;
}

.add {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 1rem;
  align-items: end;
}

.cards {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}

.cards li {
  position: relative;
}

.card {
  display: flex;
  gap: 0.75rem;
  height: 100%;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.75rem;
  color: inherit;
  text-decoration: none;
}

.card img {
  width: 72px;
  height: 96px;
  object-fit: cover;
  border-radius: 8px;
}

.info {
  flex: 1;
  display: grid;
  align-content: space-between;
  padding-right: 2.5rem;
}

progress {
  width: 100%;
  accent-color: var(--accent);
}

.x {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
}

.sync {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}

@media (max-width: 560px) {

  .add,
  .cards {
    grid-template-columns: 1fr;
  }
}
</style>