
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_ENDPOINTS } from '../services/api'

function Feedback() {
  const navigate = useNavigate()

  const [tickets, setTickets] = useState([])
  const [ticket, setTicket] = useState('')
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchTickets() {
      try {
        const token = localStorage.getItem('accessToken')

        const headers = {
          Authorization: `Bearer ${token}`,
        }

        const [ticketResponse, feedbackResponse] = await Promise.all([
          fetch(`${API_ENDPOINTS.tickets}/`, { headers }),
          fetch(`${API_ENDPOINTS.feedback}/`, { headers }),
        ])

        const ticketData = await ticketResponse.json()
        const feedbackData = await feedbackResponse.json()

        if (!ticketResponse.ok) {
          throw new Error(
            ticketData.detail || 'Unable to load tickets.'
          )
        }

        if (!feedbackResponse.ok) {
          throw new Error(
            feedbackData.detail || 'Unable to load existing feedback.'
          )
        }

        const allTickets = Array.isArray(ticketData)
          ? ticketData
          : ticketData.results || []

        const existingFeedback = Array.isArray(feedbackData)
          ? feedbackData
          : feedbackData.results || []

        const submittedTicketIds = new Set(
          existingFeedback.map((item) => Number(item.ticket))
        )

        const availableTickets = allTickets.filter(
          (item) =>
            item.status === 'RESOLVED' &&
            !submittedTicketIds.has(Number(item.id))
        )

        setTickets(availableTickets)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchTickets()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!ticket) {
      setError('Please select a resolved ticket.')
      return
    }

    if (!comment.trim()) {
      setError('Please enter your feedback.')
      return
    }

    setSubmitting(true)

    try {
      const token = localStorage.getItem('accessToken')

      const response = await fetch(
        `${API_ENDPOINTS.feedback}/`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ticket: Number(ticket),
            rating: Number(rating),
            comment: comment.trim(),
          }),
        }
      )

      const responseText = await response.text()
      let data

      try {
        data = JSON.parse(responseText)
      } catch {
        throw new Error(
          'The server returned an unexpected response. Please check the backend.'
        )
      }

      if (!response.ok) {
        throw new Error(
          data.detail ||
          data.ticket?.[0] ||
          data.rating?.[0] ||
          data.comment?.[0] ||
          'Unable to submit feedback.'
        )
      }

      setMessage('Thank you! Your feedback was submitted successfully.')

      setTickets((previous) =>
        previous.filter((item) => Number(item.id) !== Number(ticket))
      )

      setTicket('')
      setRating('5')
      setComment('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">

        <button
          onClick={() => navigate('/customer/dashboard')}
          className="mb-6 font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            Feedback & Ratings
          </h1>
          <p className="mt-2 text-slate-500">
            Share your experience with our support team.
          </p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm">

          {loading && (
            <p className="text-slate-600">
              Loading resolved tickets...
            </p>
          )}

          {!loading && tickets.length === 0 && (
            <div className="rounded-lg bg-slate-50 p-5 text-center">
              <h2 className="font-semibold text-slate-800">
                No Tickets Available for Feedback
              </h2>
              <p className="mt-2 text-slate-500">
                You can submit feedback once a ticket is resolved.
                Tickets with previously submitted feedback cannot be
                submitted again.
              </p>
            </div>
          )}

          {!loading && tickets.length > 0 && (
            <form onSubmit={handleSubmit}>

              <label className="mb-2 block font-medium text-slate-700">
                Select Resolved Ticket
              </label>

              <select
                value={ticket}
                onChange={(e) => setTicket(e.target.value)}
                className="mb-6 w-full rounded-lg border border-slate-300 bg-white p-3 outline-none focus:border-blue-500"
              >
                <option value="">Choose a ticket</option>

                {tickets.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.ticket_number} - {item.complaint_subject}
                  </option>
                ))}
              </select>

              <label className="mb-3 block font-medium text-slate-700">
                Rate Your Experience
              </label>

              <div className="mb-6 flex gap-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(String(star))}
                    className={`text-3xl ${
                      star <= Number(rating)
                        ? 'text-yellow-400'
                        : 'text-slate-300'
                    }`}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label className="mb-2 block font-medium text-slate-700">
                Your Comments
              </label>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows="5"
                placeholder="Tell us about your support experience..."
                className="w-full rounded-lg border border-slate-300 p-4 outline-none focus:border-blue-500"
              />

              <button
                type="submit"
                disabled={submitting || !ticket}
                className="mt-5 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>

            </form>
          )}

          {message && (
            <div className="mt-5 rounded-lg bg-green-50 p-4 text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-lg bg-red-50 p-4 text-red-600">
              {error}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

export default Feedback
