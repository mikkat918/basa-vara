import { request } from './apiClient'

export const authService = {
  async login({ email, password }) {
    return request('/auth/login', { method: 'POST', body: { email, password } })
  },

  async register(payload) {
    const { confirmPassword: _confirmPassword, ...body } = payload
    return request('/auth/register', { method: 'POST', body })
  },

  async forgotPassword(email) {
    return request('/auth/password-reset/request', { method: 'POST', body: { email } })
  },

  async verifyOtp({ email, otp }) {
    return request('/auth/password-reset/verify', { method: 'POST', body: { email, otp } })
  },

  async resetPassword({ resetToken, password, confirmPassword }) {
    return request('/auth/password-reset/complete', { method: 'POST', body: { resetToken, password, confirmPassword } })
  },

  async me(token) {
    return (await request('/auth/me', { token })).user
  },

  async logout() {
    return request('/auth/logout', { method: 'POST' })
  },
}
