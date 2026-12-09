<script setup lang="ts">
import AscensionSection from '../components/AscensionSection.vue'
import { usePlayerData } from '../composables/usePlayerData'
import { MOCK_CHARACTER, MOCK_FAMILIES } from '../data/mockCatalog'

// In the real app a character must be selected before its sections appear.
// For now we select the mock one so the slider has a plan to write to.
const { addCharacter } = usePlayerData()
addCharacter(MOCK_CHARACTER.id)
</script>

<template>
  <div class="home">
    <h1>{{ MOCK_CHARACTER.name }}</h1>
    <AscensionSection :character="MOCK_CHARACTER" :families="MOCK_FAMILIES" />
  </div>
</template>

<style scoped>

</style>