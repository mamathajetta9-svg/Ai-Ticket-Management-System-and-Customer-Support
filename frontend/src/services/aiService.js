
const API_BASE_URL = 'http://127.0.0.1:8000/api/ai'

function getHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
    'Content-Type': 'application/json',
  }
}

export async function classifyComplaint(complaintId) {
  const response = await fetch(
    `${API_BASE_URL}/classify/${complaintId}/`,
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
    `${API_BASE_URL}/predictions/${predictionId}/review/`,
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
    `${API_BASE_URL}/suggested-reply/${encodeURIComponent(ticketNumber)}/`,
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
