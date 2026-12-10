
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMyTickets } from '../services/ticketService'

function CustomerDashboard() {
  const navigate = useNavigate()

  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  const totalTickets = tickets.length

  const openTickets = tickets.filter(
    (ticket) =>
      ticket.status === 'OPEN' ||
      ticket.status === 'IN_PROGRESS'
  ).length

  const resolvedTickets = tickets.filter(
    (ticket) => ticket.status === 'RESOLVED'
  ).length

  function handleLogout() {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')

    window.location.replace('/')
  }

  function goToCreateTicket() {
    navigate('/customer/create-ticket')
  }

  function goToMyTickets() {
    navigate('/customer/my-tickets')
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white p-6 hidden md:block">
        <h1 className="text-2xl font-bold mb-10">
          AI Support
        </h1>

        <nav className="space-y-4">
          <button
            type="button"
            onClick={() => navigate('/customer/dashboard')}
            className="w-full text-left bg-blue-600 rounded-lg px-4 py-3"
          >
            Dashboard
          </button>

          <button
            type="button"
            onClick={goToMyTickets}
            className="w-full text-left px-4 py-3 text-slate-300 hover:bg-slate-800 rounded-lg"
          >
            My Tickets
          </button>

          <button
            type="button"
            onClick={goToCreateTicket}
            className="w-full text-left px-4 py-3 text-slate-300 hover:bg-slate-800 rounded-lg"
          >
            Create Ticket
          </button>

          <button
            type="button"
            onClick={() => navigate('/customer/faqs')}
            className="w-full text-left px-4 py-3 text-slate-300 hover:bg-slate-800 rounded-lg"
          >
            FAQs
          </button>

          <button
            type="button"
            onClick={() => navigate('/customer/ask-ai')}
            className="w-full text-left px-4 py-3 text-slate-300 hover:bg-slate-800 rounded-lg"
          >
            AI FAQ Assistant
          </button>

          <button
            type="button"
            onClick={() => navigate('/customer/notifications')}
            className="w-full text-left px-4 py-3 text-slate-300 hover:bg-slate-800 rounded-lg"
          >
            Notifications
          </button>

          <button
            type="button"
            onClick={() => navigate('/customer/feedback')}
            className="w-full text-left px-4 py-3 text-slate-300 hover:bg-slate-800 rounded-lg"
          >
            Feedback & Ratings
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10">

        {/* Header */}
        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              Customer Dashboard
            </h2>

            <p className="text-slate-500 mt-1">
              Manage your support requests in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-lg"
          >
            Logout
          </button>
        </header>

        {/* Welcome Section */}
        <section className="bg-blue-600 text-white rounded-2xl p-8 mb-8">
          <h2 className="text-2xl font-bold">
            Welcome back, {user?.username || 'Customer'}!
          </h2>

          <p className="mt-2 text-blue-100">
            We're here to help you resolve your issues quickly.
          </p>
        </section>

        {/* Ticket Summary */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">

          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-slate-500">Total Tickets</p>
            <h3 className="text-3xl font-bold text-slate-800 mt-3">
              {loading ? '...' : totalTickets}
            </h3>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-slate-500">Open Tickets</p>
            <h3 className="text-3xl font-bold text-blue-600 mt-3">
              {loading ? '...' : openTickets}
            </h3>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-slate-500">Resolved Tickets</p>
            <h3 className="text-3xl font-bold text-green-600 mt-3">
              {loading ? '...' : resolvedTickets}
            </h3>
          </div>

        </section>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {/* Quick Actions */}
        <section className="bg-white rounded-xl shadow-sm p-8">
          <h2 className="text-xl font-bold text-slate-800 mb-3">
            Need Help?
          </h2>

          <p className="text-slate-500 mb-5">
            Create a support complaint and let our team help you.
          </p>

          <button
            type="button"
            onClick={goToCreateTicket}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold"
          >
            Create New Complaint
          </button>
        </section>

      </main>
    </div>
  )
}

export default CustomerDashboard
