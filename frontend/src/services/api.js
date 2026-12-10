
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

export const API_ENDPOINTS = {
  accounts: `${API_BASE_URL}/api/accounts`,
  adminAnalytics: `${API_BASE_URL}/api/admin/analytics`,
  ai: `${API_BASE_URL}/api/ai`,
  tickets: `${API_BASE_URL}/api/tickets`,
  attachments: `${API_BASE_URL}/api/attachments`,
  faq: `${API_BASE_URL}/api/faq`,
  notifications: `${API_BASE_URL}/api/notifications`,
  feedback: `${API_BASE_URL}/api/feedback`,
}

export default API_BASE_URL
