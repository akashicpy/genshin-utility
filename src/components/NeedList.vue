<script setup lang="ts">
import { imageUrl } from '../data/storage'
import type { NeedRow } from '../domain/progress'

defineProps<{ rows: (NeedRow & { missing: number })[] }>()
const format = (n: number) => n.toLocaleString('en-US')
</script>

<template>
  <ul class="list">
    <li v-for="row in rows.filter((r) => r.name !== 'Mora')" :key="row.key">
      <img v-if="row.icon" :src="imageUrl(row.icon)" alt="" width="36" height="36" />
      <span class="name">{{ row.name }}</span>
      <span class="count">{{ format(row.need) }}</span>
      <small v-if="row.missing">Need {{ format(row.missing) }} more</small>
      <span v-else class="check" role="img" aria-label="Enough">✓</span>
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

.count {
  font-variant-numeric: tabular-nums;
}

small {
  min-width: 6.5rem;
  text-align: right;
  color: var(--text-muted);
}

.check {
  min-width: 6.5rem;
  text-align: right;
  color: var(--success);
  font-size: 1.3rem;
  font-weight: 700;
}
</style>