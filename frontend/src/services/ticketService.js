
const API_BASE_URL = 'http://127.0.0.1:8000/api/tickets'
const ATTACHMENT_BASE_URL = 'http://127.0.0.1:8000/api/attachments'

function getHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
    'Content-Type': 'application/json',
  }
}

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
  }
}

async function getResponseData(response) {
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.file?.[0] ||
      data.message ||
      'Request failed.'
    )
  }

  return data
}

export async function getMyTickets() {
  const response = await fetch(`${API_BASE_URL}/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  return getResponseData(response)
}

export async function getComplaints() {
  const response = await fetch(`${API_BASE_URL}/complaints/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  return getResponseData(response)
}

export async function createTicket(complaintId) {
  const response = await fetch(`${API_BASE_URL}/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      complaint: Number(complaintId),
    }),
  })

  const data = await getResponseData(response)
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

  return getResponseData(response)
}

export async function getTicketMessages(ticketNumber) {
  const response = await fetch(
    `${API_BASE_URL}/${ticketNumber}/messages/`,
    {
      method: 'GET',
      headers: getHeaders(),
    }
  )

  return getResponseData(response)
}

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

  return getResponseData(response)
}

// Get attachments belonging to a ticket
export async function getTicketAttachments(ticketNumber) {
  const response = await fetch(
    `${ATTACHMENT_BASE_URL}/tickets/${encodeURIComponent(ticketNumber)}/attachments/`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  )

  return getResponseData(response)
}

// Upload an attachment to a ticket
export async function uploadTicketAttachment(ticketNumber, file) {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(
    `${ATTACHMENT_BASE_URL}/tickets/${encodeURIComponent(ticketNumber)}/attachments/`,
    {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    }
  )

  return getResponseData(response)
}
