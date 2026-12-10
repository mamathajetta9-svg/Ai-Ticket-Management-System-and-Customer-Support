
import { API_ENDPOINTS } from './api'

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
  const response = await fetch(`${API_ENDPOINTS.tickets}/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  return getResponseData(response)
}

export async function getComplaints() {
  const response = await fetch(`${API_ENDPOINTS.tickets}/complaints/`, {
    method: 'GET',
    headers: getHeaders(),
  })

  return getResponseData(response)
}

export async function createTicket(complaintId) {
  const response = await fetch(`${API_ENDPOINTS.tickets}/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      complaint: Number(complaintId),
    }),
  })

  return getResponseData(response)
}

export async function updateTicketStatus(
  ticketNumber,
  status,
  resolutionNotes = ''
) {
  const response = await fetch(
    `${API_ENDPOINTS.tickets}/${ticketNumber}/status/`,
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
    `${API_ENDPOINTS.tickets}/${ticketNumber}/messages/`,
    {
      method: 'GET',
      headers: getHeaders(),
    }
  )

  return getResponseData(response)
}

export async function sendTicketMessage(ticketNumber, message) {
  const response = await fetch(
    `${API_ENDPOINTS.tickets}/${ticketNumber}/messages/`,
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

export async function getTicketAttachments(ticketNumber) {
  const response = await fetch(
    `${API_ENDPOINTS.attachments}/tickets/${encodeURIComponent(ticketNumber)}/attachments/`,
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  )

  return getResponseData(response)
}

export async function uploadTicketAttachment(ticketNumber, file) {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(
    `${API_ENDPOINTS.attachments}/tickets/${encodeURIComponent(ticketNumber)}/attachments/`,
    {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    }
  )

  return getResponseData(response)
}
