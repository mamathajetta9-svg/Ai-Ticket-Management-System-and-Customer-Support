
const API_BASE_URL = 'http://127.0.0.1:8000/api/accounts'

function getHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
    'Content-Type': 'application/json',
  }
}

export async function getAllCustomers() {
  const response = await fetch(`${API_BASE_URL}/customers/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to load customers.')
  }

  return data
}

export async function getAllAgents() {
  const response = await fetch(`${API_BASE_URL}/agents/list/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to load agents.')
  }

  return data
}

export async function updateUserStatus(userId, isActive) {
  const response = await fetch(`${API_BASE_URL}/users/${userId}/status/`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify({ is_active: isActive }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to update account status.')
  }

  return data
}

export async function createAgent(username, email, password) {
  const response = await fetch(`${API_BASE_URL}/agents/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      username,
      email,
      password,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    const errorMessage =
      data.username?.[0] ||
      data.email?.[0] ||
      data.password?.[0] ||
      data.detail ||
      'Unable to create agent.'

    throw new Error(errorMessage)
  }

  return data
}

export async function createCustomer(username, email, password) {
  const response = await fetch(`${API_BASE_URL}/register/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      username,
      email,
      password,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    const errorMessage =
      data.username?.[0] ||
      data.email?.[0] ||
      data.password?.[0] ||
      data.detail ||
      'Unable to create customer.'

    throw new Error(errorMessage)
  }

  return data
}
