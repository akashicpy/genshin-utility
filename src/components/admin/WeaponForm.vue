<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { FamilyRow } from '../../data/familiesApi'
import { saveWeapon } from '../../data/weaponsApi'
import type { WeaponRecord } from '../../data/weaponsApi'
import { SLOT_CATEGORY } from '../../domain/categories'
import { WEAPON_SLOT_FIELDS, WEAPON_TYPES } from '../../domain/gameData'
import type { WeaponSlot, WeaponType } from '../../domain/gameData'
import type { Slot } from '../../domain/types'
import { WEAPON_SIZE } from '../../lib/imageOptimizer'
import { slugify } from '../../lib/slug'
import { getSupabase } from '../../lib/supabase'
import BaseButton from '../ui/BaseButton.vue'
import BaseSelect from '../ui/BaseSelect.vue'
import BaseTextInput from '../ui/BaseTextInput.vue'
import FamilySelect from './FamilySelect.vue'
import ImageField from './ImageField.vue'

const props = defineProps<{
  weapon?: WeaponRecord | null
  families: FamilyRow[]
  existingIds: string[]
}>()

const emit = defineEmits<{
  saved: [weapon: WeaponRecord]
  cancel: []
  'new-family': [slot: WeaponSlot]
}>()

const isEdit = computed(() => Boolean(props.weapon))

const name = ref(props.weapon?.name ?? '')
const weaponType = ref<string>(props.weapon?.weaponType ?? '')
const rarity = ref<string>(props.weapon ? String(props.weapon.rarity) : '5')
const image = ref<Blob | null>(null)
const familyIds = reactive<Record<string, string>>(
  Object.fromEntries(WEAPON_SLOT_FIELDS.map(({ slot }) => [slot, props.weapon?.families[slot] ?? ''])),
)

const typeOptions = WEAPON_TYPES.map((t) => ({ value: t.value, label: t.label }))
const rarityOptions = [
  { value: '5', label: '5★' },
  { value: '4', label: '4★' },
  { value: '3', label: '3★' },
]

const id = computed(() => props.weapon?.id ?? slugify(name.value))

const problems = computed(() => {
  const list: string[] = []
  if (!name.value.trim()) list.push('Enter a name.')
  else if (!id.value) list.push('The name needs at least one letter or number.')
  else if (!isEdit.value && props.existingIds.includes(id.value)) list.push(`A weapon with the id "${id.value}" already exists.`)
  if (!weaponType.value) list.push('Choose a weapon type.')
  return list
})

const busy = ref(false)
const error = ref('')

async function onSubmit() {
  if (problems.value.length > 0) return
  busy.value = true
  error.value = ''
  try {
    const families: WeaponRecord['families'] = {}
    for (const { slot } of WEAPON_SLOT_FIELDS) if (familyIds[slot]) families[slot] = familyIds[slot]
    const saved = await saveWeapon(getSupabase(), {
      mode: isEdit.value ? 'edit' : 'create',
      weapon: {
        id: id.value,
        name: name.value.trim(),
        rarity: rarity.value === '3' ? 3 : rarity.value === '4' ? 4 : 5,
        weaponType: weaponType.value as WeaponType,
        imagePath: props.weapon?.imagePath ?? null,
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

function setFamily(slot: Slot, familyId: string) {
  familyIds[slot] = familyId
}
defineExpose({ setFamily })
</script>

<template>
  <form class="form" @submit.prevent="onSubmit">
    <div class="top">
      <ImageField v-model="image" label="Weapon image" :max-size="WEAPON_SIZE" :current-path="weapon?.imagePath" />
      <div class="basics">
        <BaseTextInput v-model="name" label="Name" placeholder="e.g. Mock Sword" />
        <p v-if="!isEdit && id" class="id">Id: <code>{{ id }}</code></p>
        <div class="pair">
          <BaseSelect v-model="weaponType" label="Type" placeholder="Choose" :options="typeOptions" />
          <BaseSelect v-model="rarity" label="Rarity" :options="rarityOptions" />
        </div>
      </div>
    </div>

    <h3>Materials</h3>
    <p class="hint">Not set slots show players a generic placeholder until you fill them in.</p>
    <div class="slots">
      <FamilySelect v-for="field in WEAPON_SLOT_FIELDS" :key="field.slot" v-model="familyIds[field.slot]"
        :label="field.label" :category="SLOT_CATEGORY[field.slot]" :families="families"
        @new="emit('new-family', field.slot)" />
    </div>

    <ul v-if="problems.length" class="problems">
      <li v-for="problem in problems" :key="problem">{{ problem }}</li>
    </ul>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="actions">
      <BaseButton type="submit" variant="primary" :disabled="busy || problems.length > 0">
        {{ busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create weapon' }}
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