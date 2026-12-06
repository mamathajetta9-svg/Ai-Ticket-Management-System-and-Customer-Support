
const API_BASE_URL = 'http://127.0.0.1:8000/api/tickets'

function getHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
    'Content-Type': 'application/json',
  }
}

export async function getMyTickets() {
  const response = await fetch(`${API_BASE_URL}/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to load tickets.')
  }

  return data
}

export async function getComplaints() {
  const response = await fetch(`${API_BASE_URL}/complaints/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to load complaints.')
  }

  return data
}

export async function createTicket(complaintId) {
  const response = await fetch(`${API_BASE_URL}/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      complaint: Number(complaintId),
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.complaint?.[0] ||
      'Unable to create ticket.'
    )
  }

  return data
}

export async function updateTicketStatus(
  ticketNumber,
  status,
  resolutionNotes = ''
) {
  const response = await fetch(
    `${API_BASE_URL}/${ticketNumber}/status/`,
    {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({
        status,
        resolution_notes: resolutionNotes,
      }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.resolution_notes?.[0] ||
      'Unable to update ticket status.'
    )
  }

  return data
}

// Get messages for a specific ticket
export async function getTicketMessages(ticketNumber) {
  const response = await fetch(
    `${API_BASE_URL}/${ticketNumber}/messages/`,
    {
      method: 'GET',
      headers: getHeaders(),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || 'Unable to load ticket messages.'
    )
  }

  return data
}

// Send a message in a specific ticket conversation
export async function sendTicketMessage(ticketNumber, message) {
  const response = await fetch(
    `${API_BASE_URL}/${ticketNumber}/messages/`,
    {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        message,
      }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.message?.[0] ||
      'Unable to send ticket message.'
    )
  }

  return data
}
