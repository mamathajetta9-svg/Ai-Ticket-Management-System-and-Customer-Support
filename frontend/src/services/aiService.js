
import { API_ENDPOINTS } from './api'

function getHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
    'Content-Type': 'application/json',
  }
}

export async function classifyComplaint(complaintId) {
  const response = await fetch(
    `${API_ENDPOINTS.ai}/classify/${complaintId}/`,
    {
      method: 'POST',
      headers: getHeaders(),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || data.detail || 'AI classification failed.')
  }

  return data
}

export async function reviewAIPrediction(predictionId, reviewData) {
  const response = await fetch(
    `${API_ENDPOINTS.ai}/predictions/${predictionId}/review/`,
    {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(reviewData),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || data.detail || 'AI review failed.')
  }

  return data
}

export async function generateSuggestedReply(ticketNumber) {
  const response = await fetch(
    `${API_ENDPOINTS.ai}/suggested-reply/${encodeURIComponent(ticketNumber)}/`,
    {
      method: 'POST',
      headers: getHeaders(),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.error || data.detail || 'Unable to generate suggested reply.'
    )
  }

  return data
}
