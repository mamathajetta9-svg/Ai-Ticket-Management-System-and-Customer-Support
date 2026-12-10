
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_ENDPOINTS } from '../services/api'

function FAQ() {
  const navigate = useNavigate()

  const [faqs, setFaqs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function fetchFAQs() {
      try {
        const token = localStorage.getItem('accessToken')

        const response = await fetch(
          `${API_ENDPOINTS.faq}/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Unable to load FAQs.')
        }

        setFaqs(Array.isArray(data) ? data : data.results || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchFAQs()
  }, [])

  const filteredFAQs = faqs.filter((faq) =>
    `${faq.question} ${faq.answer} ${faq.category || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">

        <button
          onClick={() => navigate('/customer/dashboard')}
          className="mb-6 font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-slate-500">
            Find answers to common support questions.
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions..."
          className="mb-6 w-full rounded-lg border border-slate-300 bg-white p-4 outline-none focus:border-blue-500"
        />

        {loading && (
          <p className="text-slate-600">Loading FAQs...</p>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && filteredFAQs.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-800">
              No FAQs Found
            </h2>
            <p className="mt-2 text-slate-500">
              Try another search term.
            </p>
          </div>
        )}

        {!loading && !error && filteredFAQs.length > 0 && (
          <div className="space-y-4">
            {filteredFAQs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-xl bg-white p-6 shadow-sm"
              >
                <p className="mb-2 text-sm font-medium text-blue-600">
                  {faq.category}
                </p>

                <h2 className="text-lg font-semibold text-slate-800">
                  {faq.question}
                </h2>

                <p className="mt-3 leading-7 text-slate-600">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

export default FAQ
