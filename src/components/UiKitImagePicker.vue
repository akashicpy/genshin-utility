<script setup lang="ts">
// Dev-only demo for the /ui page: how the image selects look, using little generated pictures so it
// works without any uploaded images. Add <UiKitImagePickers /> to UiKitView.vue to show it.
import { computed, ref } from 'vue'
import BaseCard from './ui/BaseCard.vue'
import ImageSelect from './ui/ImageSelect.vue'
import type { ImageOption } from './ui/ImageSelect.vue'

const tile = (letter: string, color: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" rx="24" fill="${color}"/><text x="64" y="84" font-size="64" text-anchor="middle" fill="white" font-family="sans-serif">${letter}</text></svg>`,
  )}`

const materials: ImageOption[] = [
  { id: 'm1', label: 'Mock Gem', images: ['#7b6cf6', '#6a5ce0', '#594ccb', '#483db5'].map((c, i) => ({ src: tile(String(i + 1), c), alt: `Tier ${i + 1}` })) },
  { id: 'm2', label: 'Mock Gem (no icons yet)', images: [{ src: '', alt: 'Tier 1' }, { src: '', alt: 'Tier 2' }] },
  { id: 'm3', label: 'Mock Boss Drop', images: [{ src: tile('B', '#c9604a'), alt: 'Boss drop' }] },
  { id: 'm4', label: 'Mock Talent Book', images: ['#4aa0c9', '#3b8db5', '#2c7aa0'].map((c, i) => ({ src: tile(String(i + 1), c), alt: `Tier ${i + 1}` })) },
]
const characters: ImageOption[] = [
  ['A', '#e0a458'], ['B', '#6fbf73'], ['C', '#4aa0c9'], ['D', '#c9604a'], ['E', '#7b6cf6'], ['F', '#b5b5b5'],
].map(([letter, color], i) => ({
  id: `c${i}`,
  label: `Mock Character ${letter}`,
  sublabel: i % 2 ? '4★' : '5★',
  images: [{ src: i === 5 ? '' : tile(letter ?? "", color ?? ""), alt: `Mock Character ${letter}` }],
}))

// Material: single choice, optional ("Not set"), with search
const materialOpen = ref(false)
const materialSearch = ref('')
const materialId = ref('m1')
const shownMaterials = computed(() =>
  materials.filter((m) => m.label.toLowerCase().includes(materialSearch.value.trim().toLowerCase())),
)

// Characters: pick several
const characterOpen = ref(false)
const characterSearch = ref('')
const picked = ref<string[]>(['c1'])
const shownCharacters = computed(() =>
  characters.filter((c) => c.label.toLowerCase().includes(characterSearch.value.trim().toLowerCase())),
)
const toggle = (id: string) => {
  picked.value = picked.value.includes(id) ? picked.value.filter((p) => p !== id) : [...picked.value, id]
}

// Weapon: pick one
const weaponOpen = ref(false)
const weaponId = ref('c2')
</script>

<template>
  <div class="demo">
    <BaseCard title="Image select: material (all tier icons, optional, searchable)">
      <ImageSelect v-model:open="materialOpen" v-model:search="materialSearch" label="Ascension gem"
        placeholder="Not set" :options="shownMaterials" :current="materials.find((m) => m.id === materialId) ?? null"
        :selected-ids="materialId ? [materialId] : []" searchable clearable @choose="materialId = $event"
        @clear="materialId = ''" />
    </BaseCard>
    <BaseCard title="Image select: characters (pick several, dropdown stays open)">
      <ImageSelect v-model:open="characterOpen" v-model:search="characterSearch" label="Characters"
        placeholder="Choose characters" :options="shownCharacters" :selected-ids="picked" multiple searchable
        :image-size="40" @choose="toggle" />
    </BaseCard>
    <BaseCard title="Image select: weapon (pick one)">
      <ImageSelect v-model:open="weaponOpen" label="Weapon" placeholder="Choose a weapon"
        :options="characters.slice(0, 4)" :current="characters.find((c) => c.id === weaponId) ?? null"
        :selected-ids="[weaponId]" :image-size="40" @choose="weaponId = $event" />
    </BaseCard>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  gap: 1rem;
}
</style>