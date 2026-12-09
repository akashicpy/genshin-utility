<script setup lang="ts">
// `required: true` means the parent must pass v-model (no default value makes sense here).
const model = defineModel<number>({ required: true })

withDefaults(
  defineProps<{
    label?: string
    min?: number
    max?: number
    step?: number
    /** Shown after the max, e.g. "/ 90" */
    maxLabel?: string
    disabled?: boolean
  }>(),
  { min: 0, max: 100, step: 1, disabled: false },
)
</script>

<template>
  <label class="slider">
    <span class="head">
      <span v-if="label" class="label">{{ label }}</span>
      <span class="value">
        <strong>{{ model }}</strong>
        <span v-if="maxLabel" class="max"> {{ maxLabel }}</span>
      </span>
    </span>
    <!-- .number makes v-model hand back a number, not a string -->
    <input v-model.number="model" type="range" :min="min" :max="max" :step="step" :disabled="disabled" />
  </label>
</template>

<style scoped>
.slider {
  display: grid;
  gap: 0.4rem;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
}

.label {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.value {
  font-variant-numeric: tabular-nums;
}

.max {
  color: var(--text-muted);
}

input[type='range'] {
  width: 100%;
  accent-color: var(--accent);
  cursor: pointer;
}

input[type='range']:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

input[type='range']:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 4px;
}
</style>