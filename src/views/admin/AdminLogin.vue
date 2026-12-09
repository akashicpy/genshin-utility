<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '../../components/ui/BaseButton.vue'
import BaseCard from '../../components/ui/BaseCard.vue'
import BaseTextInput from '../../components/ui/BaseTextInput.vue'
import { useAuth } from '../../composables/useAuth'

const route = useRoute()
const router = useRouter()
const { configured, isAdmin, signIn } = useAuth()

const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function onSubmit() {
  error.value = ''
  busy.value = true
  try {
    await signIn(email.value.trim(), password.value)
    if (!isAdmin.value) {
      error.value = 'You are signed in, but this account is not an admin.'
      return
    }
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/admin'
    await router.push(redirect)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not sign in.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <BaseCard title="Admin sign in">
    <p v-if="!configured" class="notice">
      Supabase is not set up yet. Add <code>VITE_SUPABASE_URL</code> and
      <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code> file and restart the dev server.
    </p>
    <!-- @submit.prevent stops the browser from reloading the page on submit -->
    <form class="form" @submit.prevent="onSubmit">
      <BaseTextInput v-model="email" label="Email" type="email" :disabled="!configured" />
      <BaseTextInput v-model="password" label="Password" type="password" :disabled="!configured" :error="error" />
      <div>
        <BaseButton type="submit" variant="primary" :disabled="!configured || busy || !email || !password">
          {{ busy ? 'Signing in…' : 'Sign in' }}
        </BaseButton>
      </div>
    </form>
  </BaseCard>
</template>

<style scoped>
.form {
  display: grid;
  gap: 1rem;
  max-width: 24rem;
}

.notice {
  color: var(--text-muted);
}

code {
  background: var(--surface-2);
  padding: 0.05rem 0.35rem;
  border-radius: 4px;
  font-size: 0.85em;
}
</style>