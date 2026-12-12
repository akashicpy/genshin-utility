<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { saveCharacter } from '../../data/charactersApi'
import type { CharacterRecord } from '../../data/charactersApi'
import { SLOT_CATEGORY } from '../../domain/categories'
import { CHARACTER_SLOT_FIELDS, ELEMENTS, WEAPON_TYPES } from '../../domain/gameData'
import type { CharacterSlot, Element, WeaponType } from '../../domain/gameData'
import type { Slot } from '../../domain/types'
import { PORTRAIT_SIZE } from '../../lib/imageOptimizer'
import { slugify } from '../../lib/slug'
import { getSupabase } from '../../lib/supabase'
import BaseButton from '../ui/BaseButton.vue'
import BaseSelect from '../ui/BaseSelect.vue'
import BaseTextInput from '../ui/BaseTextInput.vue'
import FamilyPicker from './FamilyPicker.vue'
import ImageField from './ImageField.vue'

const props = defineProps<{
  character?: CharacterRecord | null
  existingIds: string[]
}>()

const emit = defineEmits<{
  saved: [character: CharacterRecord]
  cancel: []
  'new-family': [slot: CharacterSlot]
}>()

const isEdit = computed(() => Boolean(props.character))

const name = ref(props.character?.name ?? '')
const element = ref<string>(props.character?.element ?? '')
const weaponType = ref<string>(props.character?.weaponType ?? '')
const weaponTypeOptions = WEAPON_TYPES.map((t) => ({ value: t.value, label: t.label }))
const rarity = ref<string>(props.character ? String(props.character.rarity) : '5')
const releaseVersion = ref(props.character?.releaseVersion ?? '')
const image = ref<Blob | null>(null)
// One entry per slot, '' meaning "not set"
const familyIds = reactive<Record<string, string>>(
  Object.fromEntries(CHARACTER_SLOT_FIELDS.map(({ slot }) => [slot, props.character?.families[slot] ?? ''])),
)

const elementOptions = ELEMENTS.map((e) => ({ value: e.value, label: e.label }))
const rarityOptions = [
  { value: '5', label: '5★' },
  { value: '4', label: '4★' },
]

const id = computed(() => props.character?.id ?? slugify(name.value))

const problems = computed(() => {
  const list: string[] = []
  if (!name.value.trim()) list.push('Enter a name.')
  else if (!id.value) list.push('The name needs at least one letter or number.')
  else if (!isEdit.value && props.existingIds.includes(id.value)) list.push(`A character with the id "${id.value}" already exists.`)
  if (!element.value) list.push('Choose an element.')
  return list
})

const busy = ref(false)
const error = ref('')

async function onSubmit() {
  if (problems.value.length > 0) return
  busy.value = true
  error.value = ''
  try {
    const families: CharacterRecord['families'] = {}
    for (const { slot } of CHARACTER_SLOT_FIELDS) if (familyIds[slot]) families[slot] = familyIds[slot]
    const saved = await saveCharacter(getSupabase(), {
      mode: isEdit.value ? 'edit' : 'create',
      character: {
        id: id.value,
        name: name.value.trim(),
        element: element.value as Element,
        weaponType: (weaponType.value || undefined) as WeaponType | undefined,
        rarity: rarity.value === '4' ? 4 : 5,
        imagePath: props.character?.imagePath ?? null,
        releaseVersion: releaseVersion.value,
        families,
      },
      newImage: image.value,
    })
    emit('saved', saved)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not save.'
  } finally {
    busy.value = false
  }
}

// The parent calls this after creating a family from the "+ New family" shortcut,
// so the new family is selected automatically. (React: useImperativeHandle.)
function setFamily(slot: Slot, familyId: string) {
  familyIds[slot] = familyId
}
defineExpose({ setFamily })
</script>

<template>
  <form class="form" @submit.prevent="onSubmit">
    <div class="top">
      <ImageField v-model="image" label="Portrait" :max-size="PORTRAIT_SIZE" :current-path="character?.imagePath" />
      <div class="basics">
        <BaseTextInput v-model="name" label="Name" placeholder="e.g. Mock Character" />
        <p v-if="!isEdit && id" class="id">Id: <code>{{ id }}</code></p>
        <div class="pair">
          <BaseSelect v-model="element" label="Element" placeholder="Choose" :options="elementOptions" />
          <BaseSelect v-model="rarity" label="Rarity" :options="rarityOptions" />
        </div>
        <BaseSelect v-model="weaponType" label="Weapon type" placeholder="Choose" :options="weaponTypeOptions" />
        <BaseTextInput v-model="releaseVersion" label="Release version (optional)" placeholder="e.g. 5.4" />
      </div>
    </div>

    <h3>Materials</h3>
    <p class="hint">Not set slots show players a generic placeholder until you fill them in.</p>
    <div class="slots">
      <FamilyPicker v-for="field in CHARACTER_SLOT_FIELDS" :key="field.slot" v-model="familyIds[field.slot]"
        :label="field.label" :category="SLOT_CATEGORY[field.slot]" @new="emit('new-family', field.slot)" />
    </div>

    <ul v-if="problems.length" class="problems">
      <li v-for="problem in problems" :key="problem">{{ problem }}</li>
    </ul>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="actions">
      <BaseButton type="submit" variant="primary" :disabled="busy || problems.length > 0">
        {{ busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create character' }}
      </BaseButton>
      <BaseButton :disabled="busy" @click="emit('cancel')">Cancel</BaseButton>
    </div>
  </form>
</template>

<style scoped>
.form {
  display: grid;
  gap: 1rem;
}

.top {
  display: grid;
  gap: 1rem;
  grid-template-columns: auto 1fr;
  align-items: start;
}

.basics {
  display: grid;
  gap: 0.75rem;
}

.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.id,
.hint {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.85rem;
}

h3 {
  margin: 0.5rem 0 0;
  font-size: 1rem;
}

code {
  background: var(--surface-2);
  padding: 0.05rem 0.35rem;
  border-radius: 4px;
}

.slots {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}

.problems {
  margin: 0;
  padding-left: 1.1rem;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.error {
  margin: 0;
  color: var(--danger);
}

.actions {
  display: flex;
  gap: 0.5rem;
}

@media (max-width: 560px) {
  .top {
    grid-template-columns: 1fr;
  }
}
</style>