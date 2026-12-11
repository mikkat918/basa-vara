import { ApiError } from '../utils/errors'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const BASE = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '/api'

export const apiConfig = { useMock: USE_MOCK, baseUrl: BASE }

export async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  // Services share the persisted session so protected requests cannot
  // accidentally go out without authorization headers.
  const { token: _token, ...fetchOptions } = options
  let response
  try {
    response = await fetch(`${BASE}${path}`, {
      ...fetchOptions,
      headers,
      credentials: 'include',
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch (error) {
    throw new ApiError(0, 'Network error')
  }
  if (!response.ok) {
    let message = 'Request failed'
    try {
      const payload = await response.json()
      message = payload.message || payload.details?.[0]?.message || payload.error || message
    } catch {
      // Some APIs return an empty or non-JSON error response.
    }
    throw new ApiError(response.status, message)
  }
  if (response.status === 204) return null
  return response.json()
}
