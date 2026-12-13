<script setup lang="ts">
defineProps<{ percent: number }>()
</script>

<template>
  <span class="progress">
    <progress :value="percent" max="100" />
    <span>{{ percent }}%</span>
  </span>
</template>

<style scoped>
.progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

progress {
  flex: 1;
  min-width: 0;
  accent-color: var(--accent);
}
</style>