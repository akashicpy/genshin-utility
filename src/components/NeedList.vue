<script setup lang="ts">
import { usePlayerData } from '../composables/usePlayerData'
import { imageUrl } from '../data/storage'
import type { NeedRow } from '../domain/progress'
import BaseNumberInput from './ui/BaseNumberInput.vue'

defineProps<{ rows: NeedRow[] }>()
const { data, setHad } = usePlayerData()
</script>

<template>
  <ul class="list">
    <li v-for="row in rows" :key="row.key">
      <img v-if="row.icon" :src="imageUrl(row.icon)" alt="" width="36" height="36" />
      <span class="name">{{ row.name }}</span>
      <span class="need">{{ row.need.toLocaleString('en-US') }}</span>
      <BaseNumberInput :model-value="data.had[row.key] ?? 0" :label="`${row.name}: how many you have`" hide-label
        @update:model-value="setHad(row.key, $event ?? 0)" />
      <span class="check" :aria-label="(data.had[row.key] ?? 0) >= row.need ? 'Enough' : undefined">
        {{ (data.had[row.key] ?? 0) >= row.need ? '✓' : '' }}
      </span>
    </li>
  </ul>
</template>

<style scoped>
.list {
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0;
  display: grid;
  gap: 0.5rem;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  background: var(--surface-2);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
}

.name {
  flex: 1;
  min-width: 9rem;
  font-weight: 600;
}

.need {
  font-variant-numeric: tabular-nums;
}

.check {
  width: 1.5rem;
  color: var(--success);
  font-size: 1.4rem;
  font-weight: 700;
}
</style>