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
    step?: number
    disabled?: boolean
  }>(),
  { min: 0, max: 1_000_000_000, step: 1, disabled: false },
)

// useId() gives a unique id per component instance, so <label for> can point at the
// input. (We can't wrap everything in <label>: it would forward clicks to the first button.)
const id = useId()

const clamp = (n: number) => Math.min(props.max, Math.max(props.min, Math.round(n)))

// While typing: update the model if it's a real number, but let the box be empty mid-edit.
function onInput(event: Event) {
  const el = event.target as HTMLInputElement
  if (el.value === '') return
  const n = Number(el.value)
  if (Number.isFinite(n)) model.value = clamp(n)
}

// On blur / Enter: snap the box to the real (clamped) value.
function onCommit(event: Event) {
  const el = event.target as HTMLInputElement
  const n = Number(el.value)
  model.value = el.value !== '' && Number.isFinite(n) ? clamp(n) : clamp(model.value)
  el.value = String(model.value)
}

const bump = (direction: 1 | -1) => {
  model.value = clamp(model.value + direction * props.step)
}
</script>

<template>
  <div class="field">
    <label v-if="label" :for="id" class="label" :class="{ 'sr-only': hideLabel }">{{ label }}</label>
    <div class="stepper">
      <button type="button" class="step" aria-label="Decrease" :disabled="disabled || model <= min" @click="bump(-1)">
        −
      </button>
      <input :id="id" class="input" type="number" inputmode="numeric" :min="min" :max="max" :step="step" :value="model"
        :disabled="disabled" @input="onInput" @change="onCommit" @blur="onCommit" />
      <button type="button" class="step" aria-label="Increase" :disabled="disabled || model >= max" @click="bump(1)">
        +
      </button>
    </div>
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

.stepper {
  display: inline-flex;
  align-items: stretch;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  background: var(--surface-2);
  width: fit-content;
}

.input {
  width: 6.5rem;
  background: transparent;
  color: var(--text);
  border: 0;
  text-align: center;
  font: inherit;
  font-variant-numeric: tabular-nums;
  padding: 0.45rem 0.25rem;
  -moz-appearance: textfield;
  appearance: textfield;
}

.input::-webkit-outer-spin-button,
.input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.input:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.step {
  width: 2.25rem;
  background: var(--surface);
  color: var(--text);
  border: 0;
  font-size: 1.1rem;
  cursor: pointer;
}

.step:hover:not(:disabled) {
  background: var(--border);
}

.step:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.step:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
</style>