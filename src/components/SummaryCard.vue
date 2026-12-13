<script setup lang="ts">
import { computed } from 'vue'
import { usePlayerData } from '../composables/usePlayerData'
import { imageUrl } from '../data/storage'
import { progressPercent, summaryRows } from '../domain/progress'
import type { NeedRow } from '../domain/progress'
import ProgressBar from './ProgressBar.vue'
import BaseCard from './ui/BaseCard.vue'
import BaseNumberInput from './ui/BaseNumberInput.vue'

const props = defineProps<{ sections: NeedRow[][] }>()
const { data, setHad } = usePlayerData()

const rows = computed(() => summaryRows(props.sections))
const materials = computed(() => rows.value.filter((r) => r.name !== 'Mora'))
const mora = computed(() => rows.value.find((r) => r.name === 'Mora'))
const owned = (row: NeedRow) => data.value.had[row.key] ?? 0
const format = (n: number) => n.toLocaleString('en-US')
</script>

<template>
  <BaseCard title="Summary">
    <p v-if="!rows.length">Nothing needed at these levels.</p>
    <ul>
      <li v-for="row in materials" :key="row.key">
        <img v-if="row.icon" :src="imageUrl(row.icon)" alt="" width="40" height="40" />
        <span class="name">{{ row.name }}<small>Need {{ format(row.need) }}</small></span>
        <BaseNumberInput :model-value="owned(row)" :label="`${row.name}: how many you have`" hide-label
          @update:model-value="setHad(row.key, $event ?? 0)" />
        <span class="check">{{ owned(row) >= row.need ? '✓' : '' }}</span>
      </li>
    </ul>
    <div v-if="mora" class="mora">
      <span>Total Mora: <strong>{{ format(mora.need) }}</strong></span>
      <BaseNumberInput :model-value="owned(mora)" label="Mora you have" hide-label
        @update:model-value="setHad(mora.key, $event ?? 0)" />
      <span class="check">{{ owned(mora) >= mora.need ? '✓' : '' }}</span>
    </div>
    <div class="total">
      <span>Progress</span>
      <ProgressBar :percent="progressPercent(sections, data.had)" />
    </div>
  </BaseCard>
</template>

<style scoped>
ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.75rem 1.5rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
}

li {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.name {
  flex: 1;
  min-width: 0;
  font-weight: 600;
}

small {
  display: block;
  font-weight: 400;
  color: var(--text-muted);
}

.check {
  width: 1.25rem;
  flex: none;
  color: var(--success);
  font-size: 1.4rem;
  font-weight: 700;
}

.mora {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
}

.total {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.total> :last-child {
  flex: 1;
}
</style>