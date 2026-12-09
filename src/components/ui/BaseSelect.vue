<script setup lang="ts">
export interface SelectOption {
  value: string
  label: string
}

const model = defineModel<string>({ default: '' })

defineProps<{
  label?: string
  options: SelectOption[]
  /** Shown as a disabled first entry while nothing is chosen */
  placeholder?: string
  disabled?: boolean
}>()
</script>

<template>
  <label class="field">
    <span v-if="label" class="label">{{ label }}</span>
    <select v-model="model" class="select" :disabled="disabled">
      <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.field {
  display: grid;
  gap: 0.3rem;
}

.label {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.select {
  width: 100%;
  background: var(--surface-2);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  font: inherit;
  cursor: pointer;
}

.select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.select:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>