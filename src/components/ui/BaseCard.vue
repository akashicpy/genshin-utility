<script setup lang="ts">
defineProps<{
  title?: string
}>()
</script>

<template>
  <section class="card">
    <h2 v-if="title" class="title">{{ title }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 1rem 1.25rem;
}

.title {
  margin: 0 0 0.75rem;
  font-size: 1.1rem;
}
</style>