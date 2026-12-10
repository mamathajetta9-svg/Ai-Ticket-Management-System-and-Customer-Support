
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_ENDPOINTS } from '../services/api'

function CreateTicket() {
  const navigate = useNavigate()

  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    try {
      const token = localStorage.getItem('accessToken')

      const response = await fetch(
        `${API_ENDPOINTS.tickets}/complaints/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            subject,
            description,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail ||
          data.subject?.[0] ||
          data.description?.[0] ||
          'Unable to submit your complaint.'
        )
      }

      setMessage('Your complaint was submitted successfully!')
      setSubject('')
      setDescription('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/customer/dashboard')}
          className="text-blue-600 font-medium mb-6"
        >
          ← Back to Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-sm p-8">
          <h1 className="text-2xl font-bold text-slate-800">
            Submit a Complaint
          </h1>

          <p className="text-slate-500 mt-2 mb-8">
            Tell us about the issue you're experiencing.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">
                Complaint Subject
              </label>

              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter complaint subject"
                maxLength={200}
                required
                className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Complaint Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your issue in detail..."
                rows={6}
                required
                className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:border-blue-500"
              />
            </div>

            {message && (
              <p className="bg-green-50 text-green-700 p-3 rounded-lg">
                {message}
              </p>
            )}

            {error && (
              <p className="bg-red-50 text-red-600 p-3 rounded-lg">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg disabled:opacity-60"
            >
              {loading ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default CreateTicket
