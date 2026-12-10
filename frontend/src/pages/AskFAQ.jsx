
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_ENDPOINTS } from '../services/api'

function AskFAQ() {
  const navigate = useNavigate()

  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [answered, setAnswered] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()

    if (!question.trim()) {
      setError('Please enter your question.')
      return
    }

    setLoading(true)
    setError('')
    setAnswer('')
    setAnswered(null)

    try {
      const token = localStorage.getItem('accessToken')

      const response = await fetch(
        `${API_ENDPOINTS.faq}/ask/`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ question }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to get an AI answer.')
      }

      setAnswer(data.answer)
      setAnswered(data.answered)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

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
            AI FAQ Assistant
          </h1>
          <p className="mt-2 text-slate-500">
            Ask a question and let our AI assistant help you.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white p-6 shadow-sm"
        >
          <label className="mb-3 block font-medium text-slate-700">
            Enter your question
          </label>

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Example: How can I reset my password?"
            rows="4"
            className="w-full rounded-lg border border-slate-300 p-4 outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="mt-4 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Getting Answer...' : 'Ask AI Assistant'}
          </button>
        </form>

        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {answer && (
          <div className="mt-6 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-800">
              AI Assistant Answer
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              {answer}
            </p>

            {answered === false && (
              <p className="mt-4 text-sm text-amber-700">
                This question could not be answered using the available FAQs.
              </p>
            )}
          </div>
        )}

      </div>
    </div>
  )
}

export default AskFAQ
