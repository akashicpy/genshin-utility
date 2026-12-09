<script setup lang="ts">
import './styles/theme.css'

const isDev = import.meta.env.DEV
</script>

<template>
  <header class="top">
    <nav class="nav">
      <RouterLink to="/">Home</RouterLink>
      <!-- Only shown in dev, same as the route itself -->
      <RouterLink v-if="isDev" to="/ui">UI kit</RouterLink>
    </nav>
  </header>
  <main class="page">
    <!-- The router renders whichever view matches the URL right here -->
    <RouterView />
  </main>
</template>

<style scoped>
.top {
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

.nav {
  max-width: 960px;
  margin: 0 auto;
  padding: 0.75rem 1rem;
  display: flex;
  gap: 1rem;
}

.nav a {
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 600;
}

.nav a.router-link-exact-active {
  color: var(--accent);
}

.page {
  max-width: 960px;
  margin: 0 auto;
  padding: 1.5rem 1rem;
}
</style>