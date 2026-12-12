<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import BaseButton from './BaseButton.vue'

// A select input whose dropdown rows show a picture next to the text. A native <select> can't
// display images, so this is a custom one that still behaves like a select: click to open, arrow keys,
// Enter to choose, Escape or a click outside to close. The parent loads the options (so nothing is
// fetched until the dropdown is opened: watch the `open` model).
export interface ImageOption {
  id: string
  label: string
  sublabel?: string
  /** One picture for a character/weapon, several for a material family (one per tier). Empty src = no picture yet. */
  images: { src: string; alt: string }[]
}

const props = withDefaults(
  defineProps<{
    label?: string
    placeholder?: string
    options: ImageOption[]
    /** Ids currently chosen (one in single mode, any number in multiple mode) */
    selectedIds?: string[]
    /** What the closed field shows in single mode. Passed separately because the chosen option may not be in the loaded page. */
    current?: ImageOption | null
    /** Several can be chosen: the dropdown stays open and rows show a check */
    multiple?: boolean
    /** Show a search box at the top of the dropdown (v-model:search) */
    searchable?: boolean
    /** Add a "Not set" row at the top that emits `clear` */
    clearable?: boolean
    loading?: boolean
    loadingMore?: boolean
    hasMore?: boolean
    error?: string
    emptyText?: string
    disabled?: boolean
    imageSize?: number
  }>(),
  {
    placeholder: 'Choose…',
    selectedIds: () => [],
    current: null,
    multiple: false,
    searchable: false,
    clearable: false,
    loading: false,
    loadingMore: false,
    hasMore: false,
    error: '',
    emptyText: 'Nothing to show.',
    disabled: false,
    imageSize: 32,
  },
)

const emit = defineEmits<{
  choose: [id: string]
  clear: []
  'load-more': []
}>()

const open = defineModel<boolean>('open', { default: false })
const search = defineModel<string>('search', { default: '' })

const uid = useId()
const listId = `${uid}-list`
const labelId = `${uid}-label`
const optionId = (index: number) => `${uid}-option-${index}`

const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)
const listEl = ref<HTMLElement | null>(null)

// One list for keyboard navigation: the optional "Not set" row, then the options
interface Row {
  key: string
  option: ImageOption | null // null = the "Not set" row
}
const rows = computed<Row[]>(() => [
  ...(props.clearable ? [{ key: '__clear__', option: null }] : []),
  ...props.options.map((option) => ({ key: option.id, option })),
])

const isSelected = (row: Row) => (row.option ? props.selectedIds.includes(row.option.id) : props.selectedIds.length === 0)

const activeIndex = ref(0)

function close(returnFocus = false) {
  if (!open.value) return
  open.value = false
  search.value = '' // start fresh next time
  if (returnFocus) void nextTick(() => trigger.value?.focus())
}

function toggle() {
  if (props.disabled) return
  if (open.value) close()
  else open.value = true
}

function choose(row: Row) {
  if (row.option) emit('choose', row.option.id)
  else emit('clear')
  if (!props.multiple) close(true)
}

// When the dropdown opens: start on the chosen row (or the first) and move focus into it
watch(open, async (isOpen) => {
  if (isOpen) {
    const selectedAt = rows.value.findIndex((row) => row.option && props.selectedIds.includes(row.option.id))
    activeIndex.value = Math.max(0, selectedAt)
    document.addEventListener('pointerdown', onOutsidePointer)
    await nextTick()
    if (props.searchable) searchInput.value?.focus()
    else listEl.value?.focus()
  } else {
    document.removeEventListener('pointerdown', onOutsidePointer)
  }
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsidePointer))

// New results (after typing in the search box, or loading more): keep the highlight on a real row
watch(
  () => rows.value.length,
  (length) => {
    activeIndex.value = Math.min(activeIndex.value, Math.max(0, length - 1))
  },
)
watch(search, () => {
  activeIndex.value = 0
})

watch(activeIndex, async (index) => {
  await nextTick()
  document.getElementById(optionId(index))?.scrollIntoView?.({ block: 'nearest' })
})

function onOutsidePointer(event: Event) {
  if (root.value && !root.value.contains(event.target as Node)) close()
}

// Tabbing away closes it
function onFocusOut(event: FocusEvent) {
  if (!open.value) return
  const next = event.relatedTarget as Node | null
  if (next && root.value?.contains(next)) return
  if (next === null) return // focus went nowhere in particular (e.g. a click on a scrollbar): the outside-click handler decides
  close()
}

function onKeydown(event: KeyboardEvent) {
  if (props.disabled) return
  const count = rows.value.length
  if (!open.value) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      open.value = true
    }
    return
  }
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      activeIndex.value = Math.min(count - 1, activeIndex.value + 1)
      break
    case 'ArrowUp':
      event.preventDefault()
      activeIndex.value = Math.max(0, activeIndex.value - 1)
      break
    case 'Home':
      if (!props.searchable) {
        event.preventDefault()
        activeIndex.value = 0
      }
      break
    case 'End':
      if (!props.searchable) {
        event.preventDefault()
        activeIndex.value = Math.max(0, count - 1)
      }
      break
    case 'Enter': {
      // Enter inside the search box must never submit a surrounding form
      event.preventDefault()
      const row = rows.value[activeIndex.value]
      if (row) choose(row)
      break
    }
    case 'Escape':
      event.preventDefault()
      event.stopPropagation()
      close(true)
      break
  }
}
</script>

<template>
  <div ref="root" class="select" :class="{ open, disabled }" @keydown="onKeydown" @focusout="onFocusOut">
    <span v-if="label" :id="labelId" class="label">{{ label }}</span>

    <div class="anchor">
      <button ref="trigger" type="button" class="trigger" role="combobox" aria-haspopup="listbox" :aria-expanded="open"
        :aria-controls="open ? listId : undefined" :aria-labelledby="label ? labelId : undefined" :disabled="disabled"
        @click="toggle">
        <span class="value">
          <template v-if="!multiple && current">
            <span class="images">
              <template v-for="(image, index) in current.images" :key="index">
                <img v-if="image.src" :src="image.src" :title="image.alt" alt="" :width="imageSize" :height="imageSize"
                  decoding="async" />
                <span v-else class="noimg" :title="`${image.alt} (no picture yet)`">?</span>
              </template>
            </span>
            <span class="text">{{ current.label }}</span>
          </template>
          <span v-else class="placeholder">{{ placeholder }}</span>
        </span>
        <span v-if="multiple && selectedIds.length" class="count">{{ selectedIds.length }}</span>
        <span class="chevron" aria-hidden="true">▾</span>
      </button>

      <div v-if="open" class="dropdown">
        <input v-if="searchable" ref="searchInput" v-model="search" type="text" class="search"
          placeholder="Type to search" aria-label="Search" :aria-controls="listId"
          :aria-activedescendant="rows.length ? optionId(activeIndex) : undefined" autocomplete="off" />

        <p v-if="error" class="status error" role="alert">{{ error }}</p>
        <p v-if="loading" class="status">Loading…</p>
        <!-- Judge emptiness by the options, not the rows: the optional "Not set" row is always there -->
        <p v-else-if="options.length === 0 && !error" class="status">{{ emptyText }}</p>

        <!-- mousedown.prevent: clicking a row must not pull focus away from the search box -->
        <ul v-if="!loading && rows.length > 0" :id="listId" ref="listEl" class="options" role="listbox" tabindex="-1"
          :aria-label="label" :aria-multiselectable="multiple" :aria-activedescendant="optionId(activeIndex)"
          @mousedown.prevent>
          <li v-for="(row, index) in rows" :id="optionId(index)" :key="row.key" role="option" class="option"
            :class="{ active: index === activeIndex, selected: isSelected(row), clear: !row.option }"
            :aria-selected="isSelected(row)" @click="choose(row)" @mousemove="activeIndex = index">
            <template v-if="row.option">
              <span class="images">
                <template v-for="(image, imageIndex) in row.option.images" :key="imageIndex">
                  <!-- width/height reserve the space so rows don't jump while pictures load -->
                  <img v-if="image.src" :src="image.src" :title="image.alt" alt="" :width="imageSize"
                    :height="imageSize" loading="lazy" decoding="async" />
                  <span v-else class="noimg" :title="`${image.alt} (no picture yet)`">?</span>
                </template>
                <span v-if="row.option.images.length === 0" class="noimg" title="No picture yet">?</span>
              </span>
              <span class="text">
                <span class="name">{{ row.option.label }}</span>
                <span v-if="row.option.sublabel" class="sub">{{ row.option.sublabel }}</span>
              </span>
            </template>
            <span v-else class="name muted">Not set</span>
            <span v-if="isSelected(row) && row.option" class="check" aria-hidden="true">✓</span>
          </li>
        </ul>

        <div v-if="hasMore && !loading" class="more">
          <BaseButton size="sm" :disabled="loadingMore" @click="emit('load-more')">
            {{ loadingMore ? 'Loading…' : 'Load more' }}
          </BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.select {
  display: grid;
  gap: 0.3rem;
  --size: v-bind('`${imageSize}px`');
}

.label {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.anchor {
  position: relative;
}

.trigger {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--surface-2);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.4rem 0.6rem;
  min-height: 2.6rem;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.trigger:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.disabled .trigger {
  opacity: 0.5;
  cursor: not-allowed;
}

.open .trigger {
  border-color: var(--accent);
}

.value {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.placeholder {
  color: var(--text-muted);
}

.count {
  background: var(--accent);
  color: var(--on-accent);
  border-radius: 999px;
  min-width: 1.4rem;
  padding: 0 0.4rem;
  text-align: center;
  font-size: 0.8rem;
  font-weight: 700;
}

.chevron {
  color: var(--text-muted);
  transition: transform 0.12s;
}

.open .chevron {
  transform: rotate(180deg);
}

.dropdown {
  position: absolute;
  z-index: 30;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  display: grid;
  gap: 0.4rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0.4rem;
  box-shadow: 0 10px 28px rgb(0 0 0 / 0.45);
}

.search {
  width: 100%;
  background: var(--surface-2);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.45rem 0.6rem;
  font: inherit;
}

.search:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.status {
  margin: 0;
  padding: 0.4rem 0.5rem;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.status.error {
  color: var(--danger);
}

.options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.15rem;
  max-height: 20rem;
  overflow-y: auto;
  outline: none;
}

.option {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.3rem 0.5rem;
  border-radius: 8px;
  cursor: pointer;
}

.option.active {
  background: var(--surface-2);
}

.option.selected .name {
  color: var(--accent);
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
  font-size: 0.8rem;
}

.text {
  display: grid;
  min-width: 0;
}

.name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.name.muted {
  font-weight: 400;
  color: var(--text-muted);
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

.more {
  display: flex;
  justify-content: center;
  padding-top: 0.2rem;
}
</style>