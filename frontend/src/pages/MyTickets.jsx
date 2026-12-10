
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_ENDPOINTS } from '../services/api'

function MyTickets() {
  const navigate = useNavigate()

  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchComplaints() {
      try {
        const token = localStorage.getItem('accessToken')

        const response = await fetch(
          `${API_ENDPOINTS.tickets}/complaints/`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.detail || 'Unable to load your complaints.'
          )
        }

        setComplaints(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchComplaints()
  }, [])

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-5xl">

        <button
          onClick={() => navigate('/customer/dashboard')}
          className="mb-6 font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            My Tickets
          </h1>

          <p className="mt-2 text-slate-500">
            View the complaints you have submitted.
          </p>
        </div>

        {loading && (
          <p className="text-slate-600">Loading your tickets...</p>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && complaints.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-800">
              No Complaints Yet
            </h2>

            <p className="mt-2 text-slate-500">
              You haven't submitted any complaints yet.
            </p>

            <button
              onClick={() => navigate('/customer/create-ticket')}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Create a Complaint
            </button>
          </div>
        )}

        {!loading && !error && complaints.length > 0 && (
          <div className="space-y-4">
            {complaints.map((complaint) => (
              <div
                key={complaint.id}
                className="rounded-xl bg-white p-6 shadow-sm"
              >
                <h2 className="text-lg font-semibold text-slate-800">
                  {complaint.subject}
                </h2>

                <p className="mt-3 text-slate-600">
                  {complaint.description}
                </p>

                <p className="mt-4 text-sm text-slate-400">
                  Submitted: {
                    complaint.created_at
                      ? new Date(complaint.created_at).toLocaleString()
                      : 'Date unavailable'
                  }
                </p>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

export default MyTickets
