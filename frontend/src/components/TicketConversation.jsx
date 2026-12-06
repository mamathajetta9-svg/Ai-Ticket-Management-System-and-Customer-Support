
import { useEffect, useState } from 'react'
import {
  getTicketMessages,
  sendTicketMessage,
} from '../services/ticketService'

function TicketConversation({ ticketNumber }) {
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const user = JSON.parse(localStorage.getItem('user') || 'null')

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
      await loadMessages()
    } catch (err) {
      setError(err.message || 'Unable to send message.')
    } finally {
      setSending(false)
    }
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

      <form
        onSubmit={handleSendMessage}
        className="flex gap-2 border-t border-gray-200 p-4"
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
