<script setup lang="ts">
import { computed } from 'vue'
import { categoryLabel } from '../../domain/categories.ts'
import type { FamilyCategory } from '../../domain/categories.ts'
import type { FamilyRow } from '../../data/familiesApi.ts'
import { imageUrl } from '../../data/storage.ts'
import BaseButton from '../ui/BaseButton.vue'
import BaseSelect from '../ui/BaseSelect.vue'

// Pick one existing material family for a slot. Only families of the right category are offered.
const model = defineModel<string>({ default: '' })

const props = defineProps<{
  label: string
  category: FamilyCategory
  families: FamilyRow[]
}>()

const emit = defineEmits<{ new: [] }>()

const options = computed(() => [
  { value: '', label: 'Not set' },
  ...props.families.filter((f) => f.category === props.category).map((f) => ({ value: f.id, label: f.name })),
])
const hasChoices = computed(() => options.value.length > 1)
const selected = computed(() => props.families.find((f) => f.id === model.value))
</script>

<template>
  <div class="slot">
    <BaseSelect v-model="model" :label="label" :options="options" />
    <div class="below">
      <span class="icons">
        <template v-for="(tier, index) in selected?.tiers ?? []" :key="index">
          <img v-if="tier.icon" :src="imageUrl(tier.icon)" :alt="tier.name" :title="tier.name" width="28" height="28"
            loading="lazy" />
        </template>
      </span>
      <span v-if="!hasChoices" class="hint">No {{ categoryLabel(category).toLowerCase() }} families yet.</span>
      <BaseButton size="sm" variant="ghost" @click="emit('new')">+ New family</BaseButton>
    </div>
  </div>
</template>

<style scoped>
.slot {
  display: grid;
  gap: 0.3rem;
}

.below {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  min-height: 28px;
}

.icons {
  display: flex;
  gap: 0.2rem;
}

.icons img {
  object-fit: contain;
}

.hint {
  color: var(--text-muted);
  font-size: 0.8rem;
}
</style>