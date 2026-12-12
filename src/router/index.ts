import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useAuth } from '../composables/useAuth'
import HomeView from '../views/HomeView.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/character/:id', name: 'character', component: () => import('../views/CharacterView.vue') },

  // Admin pages are lazy-loaded: players never download this code.
  { path: '/admin/login', name: 'admin-login', component: () => import('../views/admin/AdminLogin.vue') },
  {
    path: '/admin',
    component: () => import('../views/admin/AdminLayout.vue'),
    children: [
      { path: '', redirect: { name: 'admin-materials' } },
      { path: 'materials', name: 'admin-materials', component: () => import('../views/admin/AdminMaterials.vue') },
      { path: 'characters', name: 'admin-characters', component: () => import('../views/admin/AdminCharacters.vue') },
      { path: 'weapons', name: 'admin-weapons', component: () => import('../views/admin/AdminWeapons.vue') },
    ],
  },
]

// TEMPORARY dev-only component gallery (stripped from production builds).
if (import.meta.env.DEV) {
  routes.push({
    path: '/ui',
    name: 'ui-kit',
    component: () => import('../views/UiKitView.vue'),
  })
}

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Keep non-admins out of /admin. This only hides the pages: the REAL protection is the
// row-level security in schema.sql, which the database enforces no matter what the browser does.
router.beforeEach(async (to) => {
  if (!to.path.startsWith('/admin') || to.name === 'admin-login') return true
  const auth = useAuth()
  await auth.whenReady()
  if (!auth.isAdmin.value) return { name: 'admin-login', query: { redirect: to.fullPath } }
  return true
})