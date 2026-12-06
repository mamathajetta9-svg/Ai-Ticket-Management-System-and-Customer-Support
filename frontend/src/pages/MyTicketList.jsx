
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMyTickets } from '../services/ticketService'
import TicketConversation from '../components/TicketConversation'

function MyTicketList() {
  const navigate = useNavigate()

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedTicket, setSelectedTicket] = useState(null)

  useEffect(() => {
    async function fetchTickets() {
      try {
        const data = await getMyTickets()
        setTickets(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchTickets()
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
            Track your support tickets and communicate with your support agent.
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

        {!loading && !error && tickets.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-800">
              No Tickets Yet
            </h2>

            <p className="mt-2 text-slate-500">
              Your submitted complaints will appear here once an agent creates a ticket.
            </p>
          </div>
        )}

        {!loading && !error && tickets.length > 0 && (
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="rounded-xl bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">
                      {ticket.complaint_subject}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Ticket Number: {ticket.ticket_number}
                    </p>
                  </div>

                  <span className="h-fit w-fit rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                    {ticket.status}
                  </span>
                </div>

                <p className="mt-4 text-slate-600">
                  {ticket.complaint_description}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-sm text-slate-400">Category</p>
                    <p className="font-medium text-slate-700">
                      {ticket.category}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-400">Priority</p>
                    <p className="font-medium text-slate-700">
                      {ticket.priority}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-400">Created</p>
                    <p className="font-medium text-slate-700">
                      {ticket.created_at
                        ? new Date(ticket.created_at).toLocaleDateString()
                        : 'Unavailable'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() =>
                    setSelectedTicket(
                      selectedTicket === ticket.ticket_number
                        ? null
                        : ticket.ticket_number
                    )
                  }
                  className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  {selectedTicket === ticket.ticket_number
                    ? 'Close Conversation'
                    : 'Open Conversation'}
                </button>

                {selectedTicket === ticket.ticket_number && (
                  <div className="mt-5">
                    <TicketConversation
                      ticketNumber={ticket.ticket_number}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

export default MyTicketList
