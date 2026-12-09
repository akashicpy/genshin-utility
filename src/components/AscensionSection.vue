<script setup lang="ts">
import { computed } from 'vue'
import { characterAscensionCost } from '../domain/calc'
import type { Character, MaterialFamily } from '../domain/catalog'
import { CHARACTER_ASCENSION, MAX_CHARACTER_LEVEL } from '../domain/costTables'
import { resolveCost } from '../domain/resolve'
import { usePlayerData } from '../composables/usePlayerData'
import BaseButton from './ui/BaseButton.vue'
import BaseCard from './ui/BaseCard.vue'
import BaseRangeInput from './ui/BaseRangeInput.vue'

const props = defineProps<{
  character: Character
  families: Record<string, MaterialFamily>
}>()

const { data, updatePlan } = usePlayerData()

// Writable computed: get reads the saved plan, set saves a (clamped) change.
// <BaseRangeInput v-model="target"> then works like any other v-model.
const target = computed({
  get: () => data.value.plans[props.character.id]?.ascensionTarget ?? MAX_CHARACTER_LEVEL,
  set: (value: number) => updatePlan(props.character.id, { ascensionTarget: value }),
})

const cost = computed(() =>
  resolveCost(characterAscensionCost(target.value), props.character.families, props.families),
)

const ascensions = computed(() => CHARACTER_ASCENSION.filter((p) => target.value > p.level).length)

const PRESETS = [1, ...CHARACTER_ASCENSION.map((p) => p.level), MAX_CHARACTER_LEVEL]

const format = (n: number) => n.toLocaleString('en-US')
</script>

<template>
  <BaseCard title="Ascension">
    <BaseRangeInput v-model="target" label="Target level" :min="1" :max="MAX_CHARACTER_LEVEL"
      :max-label="`/ ${MAX_CHARACTER_LEVEL}`" />

    <div class="presets">
      <BaseButton v-for="level in PRESETS" :key="level" size="sm" :variant="target === level ? 'primary' : 'secondary'"
        @click="target = level">
        {{ level }}
      </BaseButton>
    </div>

    <p class="summary">
      {{ ascensions }} of {{ CHARACTER_ASCENSION.length }} ascensions · {{ format(cost.mora) }} Mora
    </p>

    <ul v-if="cost.items.length" class="items">
      <li v-for="item in cost.items" :key="item.itemId">
        <span>{{ item.name }}</span>
        <span class="qty">×{{ format(item.qty) }}</span>
      </li>
    </ul>
    <p v-else class="empty">No ascension materials needed up to level 20.</p>
  </BaseCard>
</template>

<style scoped>
.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.75rem 0;
}

.summary {
  color: var(--text-muted);
  margin: 0.5rem 0;
}

.items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.35rem;
}

.items li {
  display: flex;
  justify-content: space-between;
  background: var(--surface-2);
  border-radius: 8px;
  padding: 0.4rem 0.75rem;
}

.qty {
  font-variant-numeric: tabular-nums;
}

.empty {
  color: var(--text-muted);
}
</style>