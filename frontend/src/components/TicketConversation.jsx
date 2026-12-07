
import { useEffect, useState } from 'react'
import {
  getTicketMessages,
  sendTicketMessage,
} from '../services/ticketService'
import { generateSuggestedReply } from '../services/aiService'

function TicketConversation({ ticketNumber }) {
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const [generatingReply, setGeneratingReply] = useState(false)
  const [suggestedReply, setSuggestedReply] = useState('')

  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const isAgent = user?.role === 'AGENT'

  async function loadMessages() {
    try {
      setError('')
      const data = await getTicketMessages(ticketNumber)
      setMessages(data)
    } catch (err) {
      setError(err.message || 'Unable to load conversation.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    setMessages([])
    setSuggestedReply('')
    loadMessages()
  }, [ticketNumber])

  async function handleSendMessage(event) {
    event.preventDefault()

    const trimmedMessage = message.trim()

    if (!trimmedMessage) {
      setError('Please enter a message.')
      return
    }

    try {
      setSending(true)
      setError('')

      await sendTicketMessage(ticketNumber, trimmedMessage)

      setMessage('')
      setSuggestedReply('')
      await loadMessages()
    } catch (err) {
      setError(err.message || 'Unable to send message.')
    } finally {
      setSending(false)
    }
  }

  async function handleGenerateSuggestedReply() {
    try {
      setGeneratingReply(true)
      setError('')
      setSuggestedReply('')

      const data = await generateSuggestedReply(ticketNumber)

      setSuggestedReply(data.suggested_reply || '')

    } catch (err) {
      setError(err.message || 'Unable to generate suggested reply.')
    } finally {
      setGeneratingReply(false)
    }
  }

  function handleUseSuggestion() {
    setMessage(suggestedReply)
    setSuggestedReply('')
    setError('')
  }

  if (loading) {
    return <p className="p-4 text-gray-500">Loading conversation...</p>
  }

  return (
    <div className="flex flex-col rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-800">
          Ticket Conversation
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Ticket: {ticketNumber}
        </p>
      </div>

      <div className="max-h-96 min-h-48 space-y-4 overflow-y-auto bg-gray-50 p-4">
        {messages.length === 0 ? (
          <p className="text-center text-sm text-gray-500">
            No messages yet. Start the conversation.
          </p>
        ) : (
          messages.map((item) => {
            const isOwnMessage = item.sender_username === user?.username

            return (
              <div
                key={item.id}
                className={`flex ${
                  isOwnMessage ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 ${
                    isOwnMessage
                      ? 'bg-blue-600 text-white'
                      : 'border border-gray-200 bg-white text-gray-800'
                  }`}
                >
                  <p className="mb-1 text-xs font-semibold">
                    {item.sender_username}
                  </p>

                  <p className="break-words text-sm">
                    {item.message}
                  </p>

                  <p
                    className={`mt-2 text-right text-xs ${
                      isOwnMessage ? 'text-blue-100' : 'text-gray-400'
                    }`}
                  >
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </div>

      {error && (
        <p className="px-4 pt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {isAgent && (
        <div className="border-t border-gray-200 p-4">
          <h3 className="font-semibold text-gray-800">
            AI Suggested Reply
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Generate a reply based on the complaint and conversation history.
            Review it before sending.
          </p>

          <button
            type="button"
            onClick={handleGenerateSuggestedReply}
            disabled={generatingReply}
            className="mt-3 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generatingReply
              ? 'Generating reply...'
              : 'Generate AI Suggested Reply'}
          </button>

          {suggestedReply && (
            <div className="mt-4 rounded-lg border border-purple-200 bg-purple-50 p-4">
              <label className="text-sm font-semibold text-gray-800">
                Review and edit the suggested reply
              </label>

              <textarea
                value={suggestedReply}
                onChange={(event) =>
                  setSuggestedReply(event.target.value)
                }
                rows={6}
                className="mt-2 w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-gray-800 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />

              <button
                type="button"
                onClick={handleUseSuggestion}
                disabled={!suggestedReply.trim()}
                className="mt-3 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Use This Reply
              </button>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleSendMessage}
        className="flex flex-col gap-2 border-t border-gray-200 p-4 sm:flex-row"
      >
        <input
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Type your message..."
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <button
          type="submit"
          disabled={sending || !message.trim()}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  )
}

export default TicketConversation
