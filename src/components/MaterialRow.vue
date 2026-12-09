<script setup lang="ts">
import { computed } from 'vue'
import BaseChip from './ui/BaseChip.vue'
import BaseNumberInput from './ui/BaseNumberInput.vue'

// A NAMED model: the parent writes v-model:had="count". Use this when a component
// has more than one two-way value (a plain defineModel() is just the default "modelValue").
const had = defineModel<number>('had', { default: 0 })

const props = defineProps<{
  name: string
  needed: number
}>()

const remaining = computed(() => Math.max(0, props.needed - had.value))
const format = (n: number) => n.toLocaleString('en-US')
</script>

<template>
  <li class="row" :class="{ done: remaining === 0 }">
    <span class="name">{{ name }}</span>
    <span class="need">Need <strong>{{ format(needed) }}</strong></span>
    <BaseNumberInput v-model="had" :label="`${name}: how many you have`" hide-label />
    <BaseChip :tone="remaining === 0 ? 'success' : 'accent'">
      {{ remaining === 0 ? 'Done' : `${format(remaining)} more` }}
    </BaseChip>
  </li>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 0.5rem 0.75rem;
  background: var(--surface-2);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  list-style: none;
}

.name {
  font-weight: 600;
}

.need {
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.row.done .name {
  color: var(--text-muted);
  text-decoration: line-through;
}

@media (min-width: 560px) {
  .row {
    grid-template-columns: 1fr auto auto auto;
  }
}
</style>