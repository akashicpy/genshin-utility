<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'neutral' | 'accent' | 'success' | 'danger'
  }>(),
  { tone: 'neutral' },
)
</script>

<template>
  <span class="chip" :class="`tone-${tone}`">
    <slot />
  </span>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  padding: 0.1rem 0.55rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text-muted);
  white-space: nowrap;
}

.tone-accent {
  background: transparent;
  border-color: var(--accent);
  color: var(--accent);
}

.tone-success {
  background: transparent;
  border-color: var(--success);
  color: var(--success);
}

.tone-danger {
  background: transparent;
  border-color: var(--danger);
  color: var(--danger);
}
</style>