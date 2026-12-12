
import { API_ENDPOINTS } from './api'

export async function loginUser(username, password) {
  const response = await fetch(`${API_ENDPOINTS.accounts}/login/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || data.non_field_errors?.[0] || 'Login failed',
    )
  }

  return data
}

export async function googleLogin(idToken) {
  const response = await fetch(`${API_ENDPOINTS.accounts}/google/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id_token: idToken }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Google sign-in failed')
  }

  return data
}

export async function getMyProfile(accessToken) {
  const response = await fetch(`${API_ENDPOINTS.accounts}/profile/`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to retrieve user profile')
  }

  return data
}