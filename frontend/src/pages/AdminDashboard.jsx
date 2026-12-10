
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAdminAnalytics } from '../services/adminService'

function AdminDashboard() {
  const navigate = useNavigate()

  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const data = await getAdminAnalytics()
        setAnalytics(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadAnalytics()
  }, [])

  function handleLogout() {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    window.location.replace('/')
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="text-slate-600">Loading admin analytics...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 p-8">
        <p className="rounded-lg bg-red-50 p-4 text-red-600">{error}</p>
      </div>
    )
  }

  const statCards = [
    { title: 'Total Tickets', value: analytics.total_tickets },
    { title: 'Total Customers', value: analytics.total_customers },
    { title: 'Total Agents', value: analytics.total_agents },
    { title: 'Total Admins', value: analytics.total_admins },
    { title: 'Resolved Tickets', value: analytics.resolved_tickets },
    { title: 'Resolution Rate', value: `${analytics.resolution_rate}%` },
    { title: 'Tickets Created Today', value: analytics.tickets_created_today },
    { title: 'Closed Tickets', value: analytics.closed_tickets },
  ]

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
            onClick={() => navigate('/admin/dashboard')}
            className="w-full text-left bg-blue-600 rounded-lg px-4 py-3"
          >
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/customers')}
            className="w-full text-left hover:bg-slate-800 rounded-lg px-4 py-3"
          >
            Customer Management
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/agents')}
            className="w-full text-left hover:bg-slate-800 rounded-lg px-4 py-3"
          >
            Agent Management
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/feedback')}
            className="w-full text-left hover:bg-slate-800 rounded-lg px-4 py-3"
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
              Admin Dashboard
            </h2>

            <p className="text-slate-500 mt-1">
              Monitor and manage your support system.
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
            Welcome back, {user?.username || 'Admin'}!
          </h2>

          <p className="mt-2 text-blue-100">
            Monitor system performance and support operations from one place.
          </p>
        </section>

        {/* System Overview */}
        <section className="mb-8">
          <h2 className="text-xl font-bold text-slate-800 mb-5">
            System Overview
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((stat) => (
              <div
                key={stat.title}
                className="bg-white rounded-xl shadow-sm p-6"
              >
                <p className="text-slate-500">{stat.title}</p>
                <h3 className="text-3xl font-bold text-slate-800 mt-3">
                  {stat.value}
                </h3>
              </div>
            ))}
          </div>
        </section>

        {/* Tickets by Status */}
        <section className="bg-white rounded-xl shadow-sm p-8 mb-8">
          <h2 className="text-xl font-bold text-slate-800 mb-5">
            Tickets by Status
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {analytics.tickets_by_status.map((item) => (
              <div key={item.status} className="rounded-lg bg-slate-50 p-5">
                <p className="text-slate-500">
                  {item.status.replaceAll('_', ' ')}
                </p>
                <h3 className="text-3xl font-bold text-blue-600 mt-2">
                  {item.count}
                </h3>
              </div>
            ))}
          </div>
        </section>

        {/* Tickets by Priority */}
        <section className="bg-white rounded-xl shadow-sm p-8 mb-8">
          <h2 className="text-xl font-bold text-slate-800 mb-5">
            Tickets by Priority
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {analytics.tickets_by_priority.map((item) => (
              <div key={item.priority} className="rounded-lg bg-slate-50 p-5">
                <p className="text-slate-500">{item.priority}</p>
                <h3 className="text-3xl font-bold text-blue-600 mt-2">
                  {item.count}
                </h3>
              </div>
            ))}
          </div>
        </section>

        {/* Tickets by Category */}
        <section className="bg-white rounded-xl shadow-sm p-8">
          <h2 className="text-xl font-bold text-slate-800 mb-5">
            Tickets by Category
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {analytics.tickets_by_category.map((item) => (
              <div key={item.category} className="rounded-lg bg-slate-50 p-5">
                <p className="text-slate-500">
                  {item.category.replaceAll('_', ' ')}
                </p>
                <h3 className="text-3xl font-bold text-blue-600 mt-2">
                  {item.count}
                </h3>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  )
}

export default AdminDashboard
