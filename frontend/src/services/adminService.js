
const API_BASE_URL = 'http://127.0.0.1:8000/api/admin/analytics'

export async function getAdminAnalytics() {
  const response = await fetch(`${API_BASE_URL}/`, {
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
