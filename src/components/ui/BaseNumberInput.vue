<script setup lang="ts">
import { useId } from 'vue'

const model = defineModel<number>({ default: 0 })

const props = withDefaults(
  defineProps<{
    label?: string
    /** Keep the label for screen readers but don't show it (for compact rows) */
    hideLabel?: boolean
    min?: number
    max?: number
    disabled?: boolean
  }>(),
  { min: 0, max: 1_000_000_000, disabled: false },
)

// useId() gives a unique id per component instance, so <label for> can point at the
// input. (We can't wrap everything in <label>: it would forward clicks to the first button.)
const id = useId()

const clamp = (n: number) => Math.min(props.max, Math.max(props.min, Math.round(n)))

// Digits only: letters, minus signs and dots are removed as they are typed or pasted.
function onInput(event: Event) {
  const el = event.target as HTMLInputElement
  const digits = el.value.replace(/\D/g, '')
  el.value = digits
  if (digits !== '') model.value = clamp(Number(digits))
}

// On blur / Enter: snap the box to the real (clamped) value. An emptied box keeps the old one.
function onCommit(event: Event) {
  const el = event.target as HTMLInputElement
  model.value = clamp(el.value === '' ? model.value : Number(el.value))
  el.value = String(model.value)
}

// Select everything on focus, so typing replaces the "0" instead of adding to it
const selectAll = (event: Event) => (event.target as HTMLInputElement).select()
</script>

<template>
  <div class="field">
    <label v-if="label" :for="id" class="label" :class="{ 'sr-only': hideLabel }">{{ label }}</label>
    <input :id="id" class="input" type="text" inputmode="numeric" autocomplete="off" :value="model" :disabled="disabled"
      @focus="selectAll" @input="onInput" @change="onCommit" @blur="onCommit" />
  </div>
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

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.input {
  width: 7rem;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  text-align: center;
  font: inherit;
  font-variant-numeric: tabular-nums;
  padding: 0.45rem 0.5rem;
}

.input:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
</style>