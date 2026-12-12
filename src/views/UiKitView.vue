<script setup lang="ts">
import { onMounted, ref } from 'vue'
import MaterialRow from '../components/MaterialRow.vue'
import BaseButton from '../components/ui/BaseButton.vue'
import BaseCard from '../components/ui/BaseCard.vue'
import BaseChip from '../components/ui/BaseChip.vue'
import BaseNumberInput from '../components/ui/BaseNumberInput.vue'
import BaseRangeInput from '../components/ui/BaseRangeInput.vue'
import BaseSelect from '../components/ui/BaseSelect.vue'
import type { SelectOption } from '../components/ui/BaseSelect.vue'
import BaseTextInput from '../components/ui/BaseTextInput.vue'
import BaseToggle from '../components/ui/BaseToggle.vue'
import UiKitImagePicker from '../components/UiKitImagePicker.vue'

// ---- Demo state: plain refs, nothing here is saved ----
const text = ref('')
const textFilled = ref('Mock Character')
const had = ref(12)
const mora = ref(420000)
const ascension = ref(80)
const talent = ref(9)
const weapon = ref('')
const toggle = ref(true)
const rows = ref([
  { name: 'Mock Gemstone', needed: 6, had: 2 },
  { name: 'Mock Boss Drop', needed: 46, had: 46 },
  { name: 'Mock Common Drop III', needed: 36, had: 0 },
])
const clicks = ref(0)

const weapons: SelectOption[] = [
  { value: 'a', label: 'Mock Sword (5★)' },
  { value: 'b', label: 'Mock Bow (4★)' },
  { value: 'c', label: 'Mock Catalyst (4★)' },
]

// Read the real color values from the CSS variables so this page always matches theme.css
const SWATCHES = ['--bg', '--surface', '--surface-2', '--border', '--text', '--text-muted', '--accent', '--on-accent', '--success', '--danger']
const colorValues = ref<Record<string, string>>({})
onMounted(() => {
  const styles = getComputedStyle(document.documentElement)
  for (const name of SWATCHES) colorValues.value[name] = styles.getPropertyValue(name).trim()
})
</script>

<template>
  <div class="kit">
    <header class="intro">
      <h1>UI kit</h1>
      <p>
        Temporary, dev-only page (<code>/ui</code>). It disappears from production builds.
        Everything here is interactive but nothing is saved.
      </p>
    </header>

    <BaseCard title="Colors and text">
      <div class="swatches">
        <div v-for="name in SWATCHES" :key="name" class="swatch">
          <span class="chip-color" :style="{ background: `var(${name})` }" />
          <code>{{ name }}</code>
          <small>{{ colorValues[name] }}</small>
        </div>
      </div>
      <div class="type">
        <h1>Heading 1</h1>
        <h2>Heading 2</h2>
        <p>Body text for descriptions and summaries.</p>
        <p class="muted">Muted text for secondary information.</p>
      </div>
    </BaseCard>

    <BaseCard title="Buttons">
      <div class="row">
        <BaseButton variant="primary" @click="clicks++">Primary</BaseButton>
        <BaseButton @click="clicks++">Secondary</BaseButton>
        <BaseButton variant="ghost" @click="clicks++">Ghost</BaseButton>
        <BaseButton variant="danger" @click="clicks++">Danger</BaseButton>
      </div>
      <div class="row">
        <BaseButton size="sm" variant="primary">Small</BaseButton>
        <BaseButton size="sm">Small</BaseButton>
        <BaseButton variant="primary" disabled>Disabled</BaseButton>
        <BaseButton disabled>Disabled</BaseButton>
      </div>
      <p class="muted">Clicks so far: {{ clicks }}</p>
    </BaseCard>

    <BaseCard title="Text input">
      <div class="grid">
        <BaseTextInput v-model="text" label="Character name" placeholder="e.g. Mock Character" />
        <BaseTextInput v-model="textFilled" label="With hint" hint="Shown under the input." />
        <BaseTextInput model-value="" label="With error" error="This field is required." />
        <BaseTextInput model-value="Read only for now" label="Disabled" disabled />
      </div>
      <p class="muted">Typed: “{{ text }}”</p>
    </BaseCard>

    <BaseCard title="Number input">
      <div class="grid">
        <BaseNumberInput v-model="had" label="Owned (0 to 999)" :max="999" />
        <BaseNumberInput v-model="mora" label="Mora (steps of 10,000)" :step="10000" />
        <BaseNumberInput :model-value="5" label="Disabled" disabled />
      </div>
      <p class="muted">Owned: {{ had }} · Mora: {{ mora.toLocaleString('en-US') }}</p>
    </BaseCard>

    <BaseCard title="Range input">
      <div class="stack">
        <BaseRangeInput v-model="ascension" label="Ascension target level" :min="1" :max="90" max-label="/ 90" />
        <BaseRangeInput v-model="talent" label="Talent target level" :min="1" :max="10" max-label="/ 10" />
        <BaseRangeInput :model-value="40" label="Disabled" disabled />
      </div>
    </BaseCard>

    <BaseCard title="Select and toggle">
      <div class="grid">
        <BaseSelect v-model="weapon" label="Weapon to prefarm" placeholder="Choose a weapon" :options="weapons" />
        <div class="toggle-cell">
          <BaseToggle v-model="toggle" label="Hide finished materials" />
        </div>
      </div>
      <p class="muted">Weapon: {{ weapon || 'none' }} · Toggle: {{ toggle ? 'on' : 'off' }}</p>
    </BaseCard>

    <UiKitImagePicker />

    <BaseCard title="Chips">
      <div class="row">
        <BaseChip>Neutral</BaseChip>
        <BaseChip tone="accent">5★</BaseChip>
        <BaseChip tone="success">Done</BaseChip>
        <BaseChip tone="danger">Missing</BaseChip>
      </div>
    </BaseCard>

    <BaseCard title="Material rows (preview of the “still need” list)">
      <ul class="rows">
        <MaterialRow v-for="row in rows" :key="row.name" v-model:had="row.had" :name="row.name" :needed="row.needed" />
      </ul>
    </BaseCard>
  </div>
</template>

<style scoped>
.kit {
  display: grid;
  gap: 1rem;
}

.intro h1 {
  margin: 0 0 0.25rem;
}

.intro p,
.muted {
  color: var(--text-muted);
  margin: 0.5rem 0 0;
}

code {
  background: var(--surface-2);
  padding: 0.05rem 0.35rem;
  border-radius: 4px;
  font-size: 0.85em;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  align-items: start;
}

.stack {
  display: grid;
  gap: 1rem;
}

.toggle-cell {
  align-self: end;
  padding-bottom: 0.4rem;
}

.rows {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
}

.swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 0.6rem;
}

.swatch {
  display: grid;
  gap: 0.15rem;
  justify-items: start;
}

.swatch small {
  color: var(--text-muted);
  min-height: 1em;
}

.chip-color {
  width: 100%;
  height: 2rem;
  border-radius: 6px;
  border: 1px solid var(--border);
}

.type h1,
.type h2,
.type p {
  margin: 0.5rem 0 0;
}
</style>