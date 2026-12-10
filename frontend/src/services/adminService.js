
import { API_ENDPOINTS } from './api'

export async function getAdminAnalytics() {
  const response = await fetch(`${API_ENDPOINTS.adminAnalytics}/`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
      'Content-Type': 'application/json',
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || 'Unable to load admin analytics.'
    )
  }

  return data
}
