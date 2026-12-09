<script setup lang="ts">
import { useRouter } from 'vue-router'
import BaseButton from '../../components/ui/BaseButton.vue'
import { useAuth } from '../../composables/useAuth'

const router = useRouter()
const { signOut } = useAuth()

async function onSignOut() {
  await signOut()
  await router.push({ name: 'admin-login' })
}
</script>

<template>
  <div class="admin">
    <div class="bar">
      <h1>Admin</h1>
      <nav class="tabs">
        <RouterLink :to="{ name: 'admin-materials' }">Materials</RouterLink>
        <span class="soon">Characters (next)</span>
        <span class="soon">Weapons (next)</span>
      </nav>
      <BaseButton size="sm" @click="onSignOut">Sign out</BaseButton>
    </div>
    <RouterView />
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.bar h1 {
  margin: 0;
  font-size: 1.4rem;
}

.tabs {
  display: flex;
  gap: 1rem;
  flex: 1;
}

.tabs a {
  color: var(--text-muted);
  font-weight: 600;
  text-decoration: none;
}

.tabs a.router-link-active {
  color: var(--accent);
}

.soon {
  color: var(--text-muted);
  opacity: 0.5;
}
</style>