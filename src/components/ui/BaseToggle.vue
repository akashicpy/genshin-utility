<script setup lang="ts">
const model = defineModel<boolean>({ default: false })

defineProps<{
  label: string
  disabled?: boolean
}>()
</script>

<template>
  <label class="toggle" :class="{ disabled }">
    <!-- A real checkbox underneath keeps keyboard and screen reader support for free. -->
    <input v-model="model" type="checkbox" role="switch" :disabled="disabled" />
    <span class="track" aria-hidden="true"><span class="thumb" /></span>
    <span class="text">{{ label }}</span>
  </label>
</template>

<style scoped>
.toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  cursor: pointer;
  user-select: none;
}

.toggle.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.track {
  position: relative;
  width: 2.5rem;
  height: 1.4rem;
  border-radius: 999px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  transition: background 0.15s;
  flex: none;
}

.thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: calc(1.4rem - 6px);
  height: calc(1.4rem - 6px);
  border-radius: 50%;
  background: var(--text-muted);
  transition: transform 0.15s, background 0.15s;
}

input:checked+.track {
  background: var(--accent);
  border-color: var(--accent);
}

input:checked+.track .thumb {
  transform: translateX(1.1rem);
  background: var(--on-accent);
}

input:focus-visible+.track {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>