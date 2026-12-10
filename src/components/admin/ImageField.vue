<script setup lang="ts">
import { ref } from 'vue'
import { imageUrl } from '../../data/storage'
import { optimizeImage } from '../../lib/imageOptimizer'

// Picks an image, shrinks it to WebP in the browser, and hands the result to the parent through
// v-model. The parent uploads it when the form is saved (nothing is uploaded here).
const model = defineModel<Blob | null>({ default: null })

const props = defineProps<{
  label: string
  /** Longest side in pixels after shrinking */
  maxSize: number
  /** Path of the image already saved, shown until a new one is picked */
  currentPath?: string | null
}>()

const preview = ref('')
const sizeLabel = ref('')
const error = ref('')

async function onPick(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  error.value = ''
  try {
    const blob = await optimizeImage(file, props.maxSize)
    model.value = blob
    preview.value = URL.createObjectURL(blob)
    sizeLabel.value = `${(blob.size / 1024).toFixed(1)} KB WebP`
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not read that image.'
  }
}
</script>

<template>
  <div class="field">
    <span class="label">{{ label }}</span>
    <div class="row">
      <span class="frame">
        <img v-if="preview || currentPath" :src="preview || imageUrl(currentPath)" alt="" />
        <span v-else class="empty">No image</span>
      </span>
      <label class="pick">
        <span>{{ preview ? 'Replace image' : currentPath ? 'Change image' : 'Choose image' }}</span>
        <input type="file" accept="image/*" :aria-label="label" @change="onPick" />
        <small v-if="sizeLabel">{{ sizeLabel }}</small>
        <small v-if="error" class="error" role="alert">{{ error }}</small>
      </label>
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

.row {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.frame {
  width: 96px;
  height: 96px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px dashed var(--border);
  border-radius: 10px;
  overflow: hidden;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.frame img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.pick {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.pick small {
  color: var(--success);
}

.pick .error {
  color: var(--danger);
}
</style>