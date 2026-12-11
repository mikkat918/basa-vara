import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authService } from '../services/authService'

export const useAuthStore = defineStore('auth', () => {
  // Authentication is established by the server's HttpOnly session cookie.
  // This in-memory value is only a UI cache and is never persisted as authority.
  const session = ref(null)
  const loading = ref(false)
  const error = ref('')
  const initialized = ref(false)

  const user = computed(() => session.value?.user || null)
  const token = computed(() => session.value?.token || '')
  const isAuthenticated = computed(() => Boolean(user.value))
  const role = computed(() => user.value?.role || null)

  function persist(next) {
    session.value = next
  }

  async function login(payload) {
    loading.value = true
    error.value = ''
    try {
      const result = await authService.login(payload)
      persist(result)
      return result.user
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function register(payload) {
    loading.value = true
    error.value = ''
    try {
      const result = await authService.register(payload)
      persist(result)
      return result.user
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function restoreSession() {
    if (initialized.value) return
    initialized.value = true
    try {
      const currentUser = await authService.me()
      if (currentUser) persist({ user: currentUser })
    } catch {
      persist(null)
    }
  }

  async function logout() {
    try { await authService.logout() } finally { persist(null) }
  }

  function setUser(nextUser) {
    if (!session.value) return
    persist({ ...session.value, user: nextUser })
  }

  return { session, user, token, isAuthenticated, role, loading, error, initialized, login, register, restoreSession, logout, setUser }
})
