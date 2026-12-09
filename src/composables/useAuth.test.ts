import { describe, expect, it, vi } from 'vitest'
import { createFakeSupabase } from '../__tests__/fakeSupabase'

// useAuth keeps module-level state, so load it fresh with a fake Supabase each time
async function setup(options: Parameters<typeof createFakeSupabase>[0] = {}, configured = true) {
  vi.resetModules()
  const fake = createFakeSupabase(options)
  vi.doMock('../lib/supabase', () => ({ getSupabase: () => fake.client, isSupabaseConfigured: configured }))
  const { useAuth } = await import('./useAuth')
  return { fake, auth: useAuth() }
}

describe('useAuth', () => {
  it('is ready (and not admin) when Supabase is not configured yet', async () => {
    const { auth } = await setup({}, false)
    await auth.whenReady()
    expect(auth.ready.value).toBe(true)
    expect(auth.isAdmin.value).toBe(false)
  })

  it('knows an already signed-in admin on load', async () => {
    const { auth } = await setup({ signedIn: true, isAdmin: true })
    await auth.whenReady()
    expect(auth.isAdmin.value).toBe(true)
  })

  it('signs in an admin', async () => {
    const { auth } = await setup({ isAdmin: true })
    await auth.whenReady()
    expect(auth.isAdmin.value).toBe(false)
    await auth.signIn('me@x.com', 'correct-password')
    expect(auth.isAdmin.value).toBe(true)
  })

  it('signs in a normal user without making them an admin', async () => {
    const { auth } = await setup({ isAdmin: false })
    await auth.signIn('me@x.com', 'correct-password')
    expect(auth.session.value).not.toBeNull()
    expect(auth.isAdmin.value).toBe(false)
  })

  it('throws the server message on a wrong password', async () => {
    const { auth } = await setup()
    await expect(auth.signIn('me@x.com', 'nope')).rejects.toThrow('Invalid login credentials')
    expect(auth.session.value).toBeNull()
  })

  it('signs out', async () => {
    const { auth } = await setup({ isAdmin: true })
    await auth.signIn('me@x.com', 'correct-password')
    await auth.signOut()
    expect(auth.isAdmin.value).toBe(false)
    expect(auth.session.value).toBeNull()
  })
})