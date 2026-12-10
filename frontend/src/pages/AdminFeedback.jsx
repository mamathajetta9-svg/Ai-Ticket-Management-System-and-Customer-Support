
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_ENDPOINTS } from '../services/api'

function AdminFeedback() {
  const navigate = useNavigate()

  const [feedback, setFeedback] = useState([])
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchFeedback() {
      try {
        const token = localStorage.getItem('accessToken')
        const headers = {
          Authorization: `Bearer ${token}`,
        }

        const [feedbackResponse, ticketResponse] = await Promise.all([
        fetch(`${API_ENDPOINTS.feedback}/`, { headers }),
        fetch(`${API_ENDPOINTS.tickets}/`, { headers }),
        ])

        const feedbackData = await feedbackResponse.json()
        const ticketData = await ticketResponse.json()

        if (!feedbackResponse.ok) {
          throw new Error(
            feedbackData.detail || 'Unable to load feedback.'
          )
        }

        if (!ticketResponse.ok) {
          throw new Error(
            ticketData.detail || 'Unable to load ticket details.'
          )
        }

        setFeedback(
          Array.isArray(feedbackData)
            ? feedbackData
            : feedbackData.results || []
        )

        setTickets(
          Array.isArray(ticketData)
            ? ticketData
            : ticketData.results || []
        )
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchFeedback()
  }, [])

  function getTicket(ticketId) {
    return tickets.find(
      (item) => Number(item.id) === Number(ticketId)
    )
  }

  const averageRating = feedback.length
    ? (
        feedback.reduce((total, item) => total + Number(item.rating), 0) /
        feedback.length
      ).toFixed(1)
    : '0.0'

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        <button
          onClick={() => navigate('/admin/dashboard')}
          className="mb-6 font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            Feedback & Ratings
          </h1>
          <p className="mt-2 text-slate-500">
            Review customer feedback and monitor support satisfaction.
          </p>
        </div>

        {loading && (
          <p className="text-slate-600">Loading feedback...</p>
        )}

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="mb-8 grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Total Feedback
                </p>
                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                  {feedback.length}
                </h2>
              </div>

              <div className="rounded-xl bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Average Rating
                </p>
                <h2 className="mt-2 text-3xl font-bold text-slate-800">
                  {averageRating} / 5
                </h2>
                <p className="mt-1 text-yellow-500">
                  {'★'.repeat(Math.round(Number(averageRating)))}
                  {'☆'.repeat(5 - Math.round(Number(averageRating)))}
                </p>
              </div>
            </div>

            {feedback.length === 0 ? (
              <div className="rounded-xl bg-white p-8 text-center shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  No Feedback Submitted Yet
                </h2>
                <p className="mt-2 text-slate-500">
                  Customer feedback will appear here after submission.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5">
                  <h2 className="text-lg font-semibold text-slate-800">
                    Customer Feedback
                  </h2>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="p-4">Ticket</th>
                        <th className="p-4">Customer ID</th>
                        <th className="p-4">Rating</th>
                        <th className="p-4">Comments</th>
                        <th className="p-4">Submitted</th>
                      </tr>
                    </thead>

                    <tbody>
                      {feedback.map((item) => {
                        const ticket = getTicket(item.ticket)

                        return (
                          <tr
                            key={item.id}
                            className="border-t border-slate-100"
                          >
                            <td className="p-4 font-medium text-slate-800">
                              {ticket?.ticket_number || `Ticket #${item.ticket}`}
                            </td>

                            <td className="p-4 text-slate-600">
                              {item.customer}
                            </td>

                            <td className="p-4 whitespace-nowrap">
                              <span className="text-yellow-500">
                                {'★'.repeat(Number(item.rating))}
                              </span>
                              <span className="ml-1 text-slate-600">
                                {item.rating}/5
                              </span>
                            </td>

                            <td className="max-w-sm p-4 text-slate-600">
                              {item.comment || 'No comment provided.'}
                            </td>

                            <td className="p-4 whitespace-nowrap text-slate-500">
                              {new Date(item.created_at).toLocaleString()}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  )
}

export default AdminFeedback
