<script setup lang="ts">
// A list of choices where every choice shows its picture(s) next to its name, so people can pick by
// sight instead of remembering names. Purely presentational: the parent loads the items.
export interface ImageOption {
  id: string
  label: string
  sublabel?: string
  /** One image for a character/weapon, several for a material family (one per tier). Empty src = no image yet. */
  images: { src: string; alt: string }[]
}

const props = withDefaults(
  defineProps<{
    items: ImageOption[]
    selectedIds?: string[]
    /** list: a row per item (materials). grid: picture tiles (characters, weapons). */
    layout?: 'list' | 'grid'
    /** Picture size in pixels. Source files are at least twice this, so they stay sharp on 2x screens. */
    imageSize?: number
    /** True when several items can be selected at once (the player's character picker) */
    multiple?: boolean
    label?: string
  }>(),
  { selectedIds: () => [], layout: 'list', imageSize: 40, multiple: false },
)

const emit = defineEmits<{ choose: [id: string] }>()

const isSelected = (id: string) => props.selectedIds.includes(id)
</script>

<template>
  <ul class="options" :class="layout" role="listbox" :aria-label="label" :aria-multiselectable="multiple"
    :style="{ '--size': `${imageSize}px` }">
    <li v-for="item in items" :key="item.id">
      <button type="button" role="option" class="option" :class="{ selected: isSelected(item.id) }"
        :aria-selected="isSelected(item.id)" @click="emit('choose', item.id)">
        <span class="images">
          <template v-for="(image, index) in item.images" :key="index">
            <!-- width/height reserve the space so the page doesn't jump while images load -->
            <img v-if="image.src" :src="image.src" :title="image.alt" alt="" :width="imageSize" :height="imageSize"
              loading="lazy" decoding="async" />
            <span v-else class="noimg" :title="`${image.alt} (no image yet)`">?</span>
          </template>
          <span v-if="item.images.length === 0" class="noimg" title="No image yet">?</span>
        </span>
        <span class="text">
          <span class="name">{{ item.label }}</span>
          <span v-if="item.sublabel" class="sub">{{ item.sublabel }}</span>
        </span>
        <span v-if="isSelected(item.id)" class="check" aria-hidden="true">✓</span>
      </button>
    </li>
  </ul>
</template>

<style scoped>
.options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.35rem;
}

.options.grid {
  grid-template-columns: repeat(auto-fill, minmax(calc(var(--size) + 1.5rem), 1fr));
  gap: 0.6rem;
}

.option {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: var(--surface-2);
  color: var(--text);
  border: 2px solid transparent;
  border-radius: 10px;
  padding: 0.35rem 0.5rem;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.option:hover {
  border-color: var(--border);
}

.option:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.option.selected {
  border-color: var(--accent);
}

.images {
  display: flex;
  gap: 0.2rem;
  flex: none;
}

.images img,
.noimg {
  width: var(--size);
  height: var(--size);
  object-fit: contain;
  border-radius: 6px;
}

.noimg {
  display: grid;
  place-items: center;
  border: 1px dashed var(--border);
  color: var(--text-muted);
}

.text {
  display: grid;
  min-width: 0;
}

.name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.sub {
  color: var(--text-muted);
  font-size: 0.8rem;
}

.check {
  margin-left: auto;
  color: var(--accent);
  font-weight: 700;
}

/* grid tiles: picture on top, name underneath */
.grid .option {
  flex-direction: column;
  justify-content: flex-start;
  text-align: center;
  padding: 0.6rem 0.4rem;
}

.grid .images {
  justify-content: center;
}

.grid .images img {
  object-fit: cover;
}

.grid .text {
  justify-items: center;
}

.grid .check {
  position: absolute;
  top: 0.25rem;
  right: 0.35rem;
  margin: 0;
  background: var(--surface);
  border-radius: 999px;
  width: 1.4rem;
  height: 1.4rem;
  display: grid;
  place-items: center;
  font-size: 0.8rem;
}
</style>