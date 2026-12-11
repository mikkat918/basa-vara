import { request } from './apiClient'

export const supportService = {
  submit(payload) {
    return request('/support/contact', { method: 'POST', body: payload })
  },
}
