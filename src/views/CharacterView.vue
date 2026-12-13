<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CollapsibleCard from '../components/CollapsibleCard.vue'
import NeedList from '../components/NeedList.vue'
import SummaryCard from '../components/SummaryCard.vue'
import BaseButton from '../components/ui/BaseButton.vue'
import BaseCard from '../components/ui/BaseCard.vue'
import BaseRangeInput from '../components/ui/BaseRangeInput.vue'
import WeaponPicker from '../components/WeaponPicker.vue'
import { usePlayerData } from '../composables/usePlayerData'
import { useSavedCatalog } from '../composables/useSavedCatalog'
import { imageUrl } from '../data/storage'
import type { WeaponRecord } from '../data/weaponsApi'
import { coverSections, planSections, talentCap } from '../domain/progress'

const id = String(useRoute().params.id)
const router = useRouter()
const { data, updatePlan, removeCharacter } = usePlayerData()
const { characters, weapons, familiesFor, error } = useSavedCatalog()

const plan = computed(() => data.value.plans[id])
if (!plan.value) void router.replace('/')
const character = computed(() => characters.get(id))
const weapon = computed(() => (plan.value?.weaponId ? weapons.get(plan.value.weaponId) : undefined))

const sections = computed(() =>
  plan.value && character.value
    ? planSections(id, plan.value, character.value.families, weapon.value ?? undefined,
      familiesFor(character.value.families, weapon.value?.families ?? {}))
    : null,
)
const all = computed(() => (sections.value ? Object.values(sections.value) : []))
// In planSections order: ascension, talents, weapon
const covered = computed(() => coverSections(all.value, data.value.had))
const mora = (key: 'ascension' | 'talent' | 'weapon') => sections.value?.[key].find((r) => r.name === 'Mora')?.need ?? 0
const format = (n: number) => n.toLocaleString('en-US')

const levelPresets = [1, 20, 40, 50, 60, 70, 80, 90]

const talents = ['Normal attack', 'Elemental skill', 'Elemental burst']
function setTalent(index: number, value: number) {
  const next: [number, number, number] = [...plan.value!.talentTargets]
  next[index] = value
  updatePlan(id, { talentTargets: next })
}
const cap = computed(() => talentCap(plan.value?.ascensionTarget ?? 90))
const overCap = computed(() => plan.value?.talentTargets.some((t) => t > cap.value))

function chooseWeapon(next: WeaponRecord) {
  if (next.id === plan.value?.weaponId) return
  weapons.set(next.id, next)
  updatePlan(id, { weaponId: next.id })
}

const sure = ref(false)
function remove() {
  removeCharacter(id)
  void router.push('/')
}
</script>

<template>
  <div class="page-grid">
    <div>
      <BaseButton @click="router.push('/')">← Back</BaseButton>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <BaseCard v-if="character === null" title="No longer available">
      <p>This character was removed.</p>
      <BaseButton variant="danger" @click="remove">Delete</BaseButton>
    </BaseCard>
    <p v-else-if="!character || !plan || !sections">Loading…</p>
    <template v-else>
      <SummaryCard :sections="all" />

      <CollapsibleCard title="Ascension">
        <div class="head">
          <img v-if="character.imagePath" :src="imageUrl(character.imagePath)" :alt="character.name" />
          <div class="who">
            <h1>{{ character.name }}</h1>
            <span class="meta">{{ character.element }} {{ character.weaponType }}</span>
          </div>
          <BaseButton variant="danger" @click="sure ? remove() : (sure = true)" @blur="sure = false">
            {{ sure ? 'Sure?' : 'Delete' }}
          </BaseButton>
        </div>
        <BaseRangeInput :model-value="plan.ascensionTarget" label="Target level" :min="1" :max="90" max-label="/ 90"
          @update:model-value="updatePlan(id, { ascensionTarget: $event })" />
        <div class="presets">
          <BaseButton v-for="level in levelPresets" :key="level" size="sm"
            :variant="plan.ascensionTarget === level ? 'primary' : 'secondary'"
            @click="updatePlan(id, { ascensionTarget: level })">
            {{ level }}
          </BaseButton>
        </div>
        <p>Ascension and levelling Mora: {{ format(mora('ascension')) }}</p>
        <NeedList :rows="covered[0]!" />
      </CollapsibleCard>

      <CollapsibleCard title="Talents">
        <BaseRangeInput v-for="(name, i) in talents" :key="name" :model-value="plan.talentTargets[i]!" :label="name"
          :min="1" :max="10" @update:model-value="setTalent(i, $event)" />
        <p v-if="overCap" class="warn" role="status">
          At level {{ plan.ascensionTarget }}, talents can only reach {{ cap }}. Raise the ascension level to go higher.
        </p>
        <p>Talent Mora: {{ format(mora('talent')) }}</p>
        <NeedList :rows="covered[1]!" />
      </CollapsibleCard>

      <CollapsibleCard title="Weapon">
        <WeaponPicker :type="character.weaponType" :selected="weapon" @select="chooseWeapon" />
        <p v-if="weapon === null">That weapon is no longer available. Choose another.</p>
        <template v-if="weapon">
          <BaseRangeInput :model-value="plan.weaponTarget" label="Weapon level" :min="1" :max="90"
            @update:model-value="updatePlan(id, { weaponTarget: $event })" />
          <p>Weapon Mora: {{ format(mora('weapon')) }}</p>
          <NeedList :rows="covered[2]!" />
        </template>
      </CollapsibleCard>
    </template>
  </div>
</template>

<style scoped>
.page-grid {
  display: grid;
  gap: 1rem;
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.head img {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
}

.who {
  flex: 1;
  min-width: 10rem;
}

h1 {
  margin: 0;
  font-size: 1.4rem;
}

.meta {
  text-transform: capitalize;
  color: var(--text-muted);
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.75rem;
}

.warn {
  color: #f5d142;
}
</style>