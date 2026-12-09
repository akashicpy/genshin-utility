<script setup lang="ts">
// withDefaults gives props default values (React: default parameter values).
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md'
    disabled?: boolean
  }>(),
  { variant: 'secondary', size: 'md', disabled: false },
)
// No emits needed: attributes the parent adds (@click, aria-label, ...) automatically
// "fall through" onto this component's single root <button>. React would need {...rest}.
</script>

<template>
  <button type="button" class="btn" :class="[`btn-${variant}`, `btn-${size}`]" :disabled="disabled">
    <slot />
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: 1px solid transparent;
  border-radius: 8px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: filter 0.12s, background 0.12s;
}

.btn-md {
  padding: 0.45rem 0.9rem;
}

.btn-sm {
  padding: 0.2rem 0.6rem;
  font-size: 0.85rem;
}

.btn:hover:not(:disabled) {
  filter: brightness(1.12);
}

.btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--accent);
  color: var(--on-accent);
}

.btn-secondary {
  background: var(--surface-2);
  color: var(--text);
  border-color: var(--border);
}

.btn-ghost {
  background: transparent;
  color: var(--text);
}

.btn-danger {
  background: var(--danger);
  color: #fff;
}
</style>