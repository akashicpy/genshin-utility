<script setup lang="ts">
import { ref, useId } from 'vue'

defineProps<{ title: string }>()
const open = ref(true)
const bodyId = useId()
</script>

<template>
  <section class="card">
    <h2>
      <button type="button" :aria-expanded="open" :aria-controls="bodyId" @click="open = !open">
        <span>{{ title }}</span>
        <span class="caret" :class="{ open }" aria-hidden="true" />
      </button>
    </h2>
    <!-- v-show keeps the sliders and weapon picker as they were while collapsed -->
    <div v-show="open" :id="bodyId" class="body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 1rem 1.25rem;
}

h2 {
  margin: 0;
  font-size: 1.1rem;
}

button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  background: none;
  border: 0;
  padding: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.caret {
  width: 0.55rem;
  height: 0.55rem;
  margin-right: 0.25rem;
  border-right: 2px solid;
  border-bottom: 2px solid;
  transform: rotate(45deg);
}

.caret.open {
  transform: rotate(225deg);
}

.body {
  margin-top: 0.75rem;
}
</style>