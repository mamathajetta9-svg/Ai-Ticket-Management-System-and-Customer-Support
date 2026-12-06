
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  getMyTickets,
  getComplaints,
  createTicket,
  updateTicketStatus,
} from '../services/ticketService'

import {
  classifyComplaint,
  reviewAIPrediction,
} from '../services/aiService'

import TicketConversation from '../components/TicketConversation'

const CATEGORIES = [
  { value: 'ACCOUNT_ACCESS', label: 'Account Access' },
  { value: 'TECHNICAL_ISSUE', label: 'Technical Issue' },
  { value: 'PAYMENT_BILLING', label: 'Payment & Billing' },
  { value: 'SERVICE_REQUEST', label: 'Service Request' },
  { value: 'SECURITY_FRAUD', label: 'Security & Fraud' },
  { value: 'GENERAL', label: 'General' },
]

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
]

const STATUSES = [
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
]

function AgentDashboard() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const [complaints, setComplaints] = useState([])
  const [tickets, setTickets] = useState([])
  const [predictions, setPredictions] = useState({})
  const [corrections, setCorrections] = useState({})
  const [ticketStatuses, setTicketStatuses] = useState({})
  const [resolutionNotes, setResolutionNotes] = useState({})
  const [selectedTicket, setSelectedTicket] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [processingId, setProcessingId] = useState(null)

  async function loadDashboard() {
    try {
      setError('')

      const [complaintData, ticketData] = await Promise.all([
        getComplaints(),
        getMyTickets(),
      ])

      setComplaints(
        Array.isArray(complaintData) ? complaintData : []
      )

      setTickets(
        Array.isArray(ticketData) ? ticketData : []
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  function handleLogout() {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    window.location.replace('/')
  }

  function getErrorMessage(err) {
    if (typeof err.message === 'string') {
      return err.message
    }
    return 'Something went wrong. Please try again.'
  }

  async function handleClassify(complaintId) {
    setProcessingId(complaintId)
    setError('')
    setSuccess('')

    try {
      const data = await classifyComplaint(complaintId)
      const prediction = data.prediction

      setPredictions(previous => ({
        ...previous,
        [complaintId]: prediction,
      }))

      setCorrections(previous => ({
        ...previous,
        [complaintId]: {
          category: prediction.predicted_category,
          priority: prediction.predicted_priority,
        },
      }))

      setSuccess('AI classification completed successfully.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  async function handleReview(complaintId, accepted) {
    const prediction = predictions[complaintId]

    if (!prediction) return

    setProcessingId(complaintId)
    setError('')
    setSuccess('')

    const reviewData = accepted
      ? { is_accepted: true }
      : {
          is_accepted: false,
          reviewed_category: corrections[complaintId]?.category,
          reviewed_priority: corrections[complaintId]?.priority,
        }

    try {
      const data = await reviewAIPrediction(
        prediction.id,
        reviewData
      )

      setPredictions(previous => ({
        ...previous,
        [complaintId]: data.prediction,
      }))

      setSuccess('AI prediction reviewed successfully.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  async function handleCreateTicket(complaintId) {
    setProcessingId(complaintId)
    setError('')
    setSuccess('')

    try {
      await createTicket(complaintId)
      setSuccess('Ticket created successfully!')
      await loadDashboard()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  async function handleStatusUpdate(ticket) {
    const newStatus = ticketStatuses[ticket.ticket_number] || ticket.status
    const notes = resolutionNotes[ticket.ticket_number] || ''

    if (newStatus === 'RESOLVED' && !notes.trim()) {
      setError('Please enter resolution notes before resolving a ticket.')
      return
    }

    setProcessingId(ticket.ticket_number)
    setError('')
    setSuccess('')

    try {
      await updateTicketStatus(
        ticket.ticket_number,
        newStatus,
        notes
      )

      setSuccess(`Ticket ${ticket.ticket_number} updated successfully.`)
      await loadDashboard()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  const resolvedTickets = tickets.filter(
    ticket => ticket.status === 'RESOLVED'
  )

  const openTickets = tickets.filter(
    ticket =>
      ticket.status === 'OPEN' ||
      ticket.status === 'IN_PROGRESS'
  )

  function hasTicket(complaintId) {
    return tickets.some(
      ticket => ticket.complaint_id === complaintId
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen flex-col md:flex-row">

        {/* Sidebar */}
        <aside className="w-full bg-slate-900 p-6 text-white md:w-64">
          <h2 className="text-2xl font-bold">SupportDesk</h2>

          <p className="mt-2 text-sm text-slate-400">
            Agent Workspace
          </p>

          <nav className="mt-8 space-y-3">
            <button
              className="w-full rounded-lg bg-blue-600 px-4 py-3 text-left"
            >
              Dashboard
            </button>
          </nav>

          <button
            onClick={handleLogout}
            className="mt-8 w-full rounded-lg bg-red-600 px-4 py-3 text-left hover:bg-red-700"
          >
            Logout
          </button>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-5 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">
                Agent Dashboard
              </h1>

              <p className="mt-2 text-slate-600">
                Welcome, {user?.username || 'Agent'}!
              </p>
            </div>

            <span className="rounded-full bg-blue-100 px-4 py-2 font-medium text-blue-700">
              Support Agent
            </span>
          </div>

          {error && (
            <div className="mt-6 rounded-lg bg-red-100 p-4 text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-6 rounded-lg bg-green-100 p-4 text-green-700">
              {success}
            </div>
          )}

          {loading ? (
            <p className="mt-8 text-slate-600">
              Loading dashboard...
            </p>
          ) : (
            <>
              {/* Statistics */}
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <p className="text-sm text-slate-500">
                    Total Complaints
                  </p>
                  <h2 className="mt-3 text-3xl font-bold text-slate-800">
                    {complaints.length}
                  </h2>
                </div>

                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <p className="text-sm text-slate-500">
                    My Tickets
                  </p>
                  <h2 className="mt-3 text-3xl font-bold text-slate-800">
                    {tickets.length}
                  </h2>
                </div>

                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <p className="text-sm text-slate-500">
                    Resolved Tickets
                  </p>
                  <h2 className="mt-3 text-3xl font-bold text-slate-800">
                    {resolvedTickets.length}
                  </h2>
                </div>
              </div>

              {/* Customer Complaints */}
              <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-slate-800">
                  Customer Complaints & AI Classification
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Classify complaints, review AI suggestions and create tickets.
                </p>

                {complaints.length === 0 ? (
                  <p className="mt-5 text-slate-500">
                    No customer complaints found.
                  </p>
                ) : (
                  <div className="mt-5 space-y-5">
                    {complaints.map(complaint => {
                      const prediction = predictions[complaint.id]
                      const alreadyHasTicket = hasTicket(complaint.id)
                      const isProcessing = processingId === complaint.id

                      return (
                        <div
                          key={complaint.id}
                          className="rounded-xl border border-slate-200 p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-lg font-semibold text-slate-800">
                              {complaint.subject}
                            </h3>

                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                              Complaint #{complaint.id}
                            </span>
                          </div>

                          <p className="mt-3 text-sm text-slate-600">
                            {complaint.description}
                          </p>

                          <p className="mt-3 text-xs text-slate-500">
                            Customer: {complaint.customer_username}
                          </p>

                          {alreadyHasTicket ? (
                            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                              A ticket has already been created for this complaint.
                            </p>
                          ) : (
                            <>
                              {!prediction && (
                                <button
                                  type="button"
                                  onClick={() => handleClassify(complaint.id)}
                                  disabled={isProcessing}
                                  className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                  {isProcessing
                                    ? 'Classifying...'
                                    : 'Classify with AI'}
                                </button>
                              )}

                              {prediction && (
                                <div className="mt-5 rounded-lg bg-slate-50 p-4">
                                  <h4 className="font-semibold text-slate-800">
                                    AI Classification Result
                                  </h4>

                                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div>
                                      <p className="text-xs text-slate-500">
                                        Predicted Category
                                      </p>
                                      <p className="mt-1 text-sm font-medium text-slate-800">
                                        {prediction.predicted_category}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-xs text-slate-500">
                                        Predicted Priority
                                      </p>
                                      <p className="mt-1 text-sm font-medium text-slate-800">
                                        {prediction.predicted_priority}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-xs text-slate-500">
                                        Confidence
                                      </p>
                                      <p className="mt-1 text-sm font-medium text-slate-800">
                                        {prediction.confidence !== null
                                          ? `${(Number(prediction.confidence) * 100).toFixed(1)}%`
                                          : 'Not available'}
                                      </p>
                                    </div>
                                  </div>

                                  {prediction.explanation && (
                                    <p className="mt-3 text-sm text-slate-600">
                                      {prediction.explanation}
                                    </p>
                                  )}

                                  {prediction.is_accepted === null ? (
                                    <div className="mt-5 border-t border-slate-200 pt-4">
                                      <h4 className="font-semibold text-slate-800">
                                        Review AI Suggestion
                                      </h4>

                                      <p className="mt-1 text-sm text-slate-500">
                                        Accept the AI result or correct its category and priority.
                                      </p>

                                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                          <label className="text-sm font-medium text-slate-700">
                                            Corrected Category
                                          </label>

                                          <select
                                            value={
                                              corrections[complaint.id]?.category ||
                                              prediction.predicted_category
                                            }
                                            onChange={e =>
                                              setCorrections(previous => ({
                                                ...previous,
                                                [complaint.id]: {
                                                  ...previous[complaint.id],
                                                  category: e.target.value,
                                                },
                                              }))
                                            }
                                            className="mt-2 w-full rounded-lg border border-slate-300 p-2"
                                          >
                                            {CATEGORIES.map(category => (
                                              <option
                                                key={category.value}
                                                value={category.value}
                                              >
                                                {category.label}
                                              </option>
                                            ))}
                                          </select>
                                        </div>

                                        <div>
                                          <label className="text-sm font-medium text-slate-700">
                                            Corrected Priority
                                          </label>

                                          <select
                                            value={
                                              corrections[complaint.id]?.priority ||
                                              prediction.predicted_priority
                                            }
                                            onChange={e =>
                                              setCorrections(previous => ({
                                                ...previous,
                                                [complaint.id]: {
                                                  ...previous[complaint.id],
                                                  priority: e.target.value,
                                                },
                                              }))
                                            }
                                            className="mt-2 w-full rounded-lg border border-slate-300 p-2"
                                          >
                                            {PRIORITIES.map(priority => (
                                              <option
                                                key={priority.value}
                                                value={priority.value}
                                              >
                                                {priority.label}
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>

                                      <div className="mt-4 flex flex-wrap gap-3">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleReview(complaint.id, true)
                                          }
                                          disabled={isProcessing}
                                          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                                        >
                                          Accept AI Suggestion
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleReview(complaint.id, false)
                                          }
                                          disabled={isProcessing}
                                          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
                                        >
                                          Reject & Save Corrections
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                                      AI prediction reviewed.
                                      <p className="mt-1">
                                        Final category: {prediction.reviewed_category}
                                      </p>
                                      <p>
                                        Final priority: {prediction.reviewed_priority}
                                      </p>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCreateTicket(complaint.id)
                                        }
                                        disabled={isProcessing}
                                        className="mt-4 rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                      >
                                        {isProcessing
                                          ? 'Creating...'
                                          : 'Create Ticket'}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* My Tickets */}
              <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-slate-800">
                  My Tickets
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Open and in-progress tickets: {openTickets.length}
                </p>

                {tickets.length === 0 ? (
                  <p className="mt-4 text-slate-500">
                    You have not created any tickets yet.
                  </p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {tickets.map(ticket => (
                      <div
                        key={ticket.id}
                        className="rounded-lg border border-slate-200 p-4"
                      >
                        <h3 className="font-semibold text-slate-800">
                          {ticket.ticket_number}
                        </h3>

                        <p className="mt-1 text-sm text-slate-600">
                          {ticket.complaint_subject}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
                          <span>Category: {ticket.category}</span>
                          <span>Priority: {ticket.priority}</span>
                          <span>Status: {ticket.status}</span>
                        </div>

                        {ticket.status !== 'RESOLVED' && (
                          <div className="mt-4 space-y-3">
                            <div>
                              <label className="text-sm font-medium text-slate-700">
                                Update Status
                              </label>

                              <select
                                value={
                                  ticketStatuses[ticket.ticket_number] ||
                                  ticket.status
                                }
                                onChange={e =>
                                  setTicketStatuses(previous => ({
                                    ...previous,
                                    [ticket.ticket_number]: e.target.value,
                                  }))
                                }
                                className="mt-2 w-full rounded-lg border border-slate-300 p-2 sm:w-64"
                              >
                                {STATUSES.map(item => (
                                  <option
                                    key={item.value}
                                    value={item.value}
                                  >
                                    {item.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {(ticketStatuses[ticket.ticket_number] ||
                              ticket.status) === 'RESOLVED' && (
                              <div>
                                <label className="text-sm font-medium text-slate-700">
                                  Resolution Notes
                                </label>

                                <textarea
                                  value={
                                    resolutionNotes[ticket.ticket_number] || ''
                                  }
                                  onChange={e =>
                                    setResolutionNotes(previous => ({
                                      ...previous,
                                      [ticket.ticket_number]: e.target.value,
                                    }))
                                  }
                                  rows={3}
                                  placeholder="Explain how the customer's issue was resolved..."
                                  className="mt-2 w-full rounded-lg border border-slate-300 p-3"
                                />
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => handleStatusUpdate(ticket)}
                              disabled={
                                processingId === ticket.ticket_number
                              }
                              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              {processingId === ticket.ticket_number
                                ? 'Updating...'
                                : 'Update Ticket Status'}
                            </button>
                          </div>
                        )}

                        {/* Ticket Conversation */}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTicket(
                              selectedTicket === ticket.ticket_number
                                ? null
                                : ticket.ticket_number
                            )
                          }
                          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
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
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default AgentDashboard
