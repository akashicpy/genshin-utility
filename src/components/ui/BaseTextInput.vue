<script setup lang="ts">
// defineModel() is the shortcut for two-way binding. The parent writes
// <BaseTextInput v-model="name" /> and `model` here is a ref that reads the
// parent's value and writes back to it when assigned. No props + emit pair to wire up.
const model = defineModel<string>({ default: '' })

withDefaults(defineProps<{
  label?: string
  type?: 'text' | 'email' | 'password'
  placeholder?: string
  hint?: string
  error?: string
  disabled?: boolean
}>(), { type: 'text' })
</script>

<template>
  <label class="field">
    <span v-if="label" class="label">{{ label }}</span>
    <input v-model="model" class="input" :class="{ invalid: error }" :type="type" :placeholder="placeholder"
      :disabled="disabled" />
    <span v-if="error" class="message error">{{ error }}</span>
    <span v-else-if="hint" class="message">{{ hint }}</span>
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

.input {
  width: 100%;
  background: var(--surface-2);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  font: inherit;
}

.input::placeholder {
  color: var(--text-muted);
  opacity: 0.7;
}

.input:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.input.invalid {
  border-color: var(--danger);
}

.input:disabled {
  opacity: 0.5;
}

.message {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.message.error {
  color: var(--danger);
}
</style>