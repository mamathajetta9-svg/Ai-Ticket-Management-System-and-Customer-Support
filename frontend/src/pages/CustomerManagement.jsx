
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createCustomer,
  getAllCustomers,
  updateUserStatus,
} from '../services/userService'

function CustomerManagement() {
  const navigate = useNavigate()

  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [creating, setCreating] = useState(false)

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  })

  async function loadCustomers() {
    try {
      setLoading(true)
      setError('')
      const data = await getAllCustomers()
      setCustomers(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  function handleInputChange(event) {
    const { name, value } = event.target
    setFormData((previous) => ({ ...previous, [name]: value }))
  }

  async function handleCreateCustomer(event) {
    event.preventDefault()

    try {
      setCreating(true)
      setError('')
      setSuccess('')

      await createCustomer(
        formData.username,
        formData.email,
        formData.password
      )

      setSuccess('New customer created successfully!')
      setFormData({ username: '', email: '', password: '' })
      await loadCustomers()
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleStatusChange(customer) {
    const newStatus = !customer.is_active

    try {
      setUpdatingId(customer.id)
      setError('')
      setSuccess('')

      const response = await updateUserStatus(customer.id, newStatus)

      setCustomers((previousCustomers) =>
        previousCustomers.map((item) =>
          item.id === customer.id ? response.user : item
        )
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <h1 className="text-2xl font-bold">AI Support</h1>

          <nav className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/admin/dashboard')}
              className="px-4 py-2 rounded-lg hover:bg-slate-700"
            >
              Dashboard
            </button>

            <button
              onClick={() => navigate('/admin/customers')}
              className="px-4 py-2 rounded-lg bg-blue-600"
            >
              Customer Management
            </button>

            <button
              onClick={() => navigate('/admin/agents')}
              className="px-4 py-2 rounded-lg hover:bg-slate-700"
            >
              Agent Management
            </button>
          </nav>
        </div>
      </header>

      <main className="p-6 md:p-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-bold text-slate-800">
                Customer Management
              </h2>
              <p className="text-slate-500 mt-2">
                Create and manage registered customer accounts.
              </p>
            </div>

            <button
              onClick={loadCustomers}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg disabled:opacity-50"
            >
              Refresh Customers
            </button>
          </div>

          {error && (
            <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-6">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-100 text-green-700 p-4 rounded-lg mb-6">
              {success}
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              Create New Customer
            </h3>

            <p className="text-sm text-slate-500 mb-6">
              Register a new customer account.
            </p>

            <form onSubmit={handleCreateCustomer}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Username
                  </label>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    required
                    className="w-full border border-slate-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter username"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className="w-full border border-slate-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter email address"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Password
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    required
                    minLength={8}
                    className="w-full border border-slate-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter password"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50"
              >
                {creating ? 'Creating Customer...' : 'Create Customer'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            {loading ? (
              <p className="p-6 text-slate-500">Loading customers...</p>
            ) : customers.length === 0 ? (
              <p className="p-6 text-slate-500">No customers found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-600 text-sm">
                    <tr>
                      <th className="p-4">ID</th>
                      <th className="p-4">Username</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Joined Date</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {customers.map((customer) => (
                      <tr key={customer.id} className="border-t border-slate-100">
                        <td className="p-4 text-slate-600">{customer.id}</td>
                        <td className="p-4 font-medium text-slate-800">
                          {customer.username}
                        </td>
                        <td className="p-4 text-slate-600">{customer.email}</td>
                        <td className="p-4 text-slate-600">
                          {new Date(customer.date_joined).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              customer.is_active
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {customer.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => handleStatusChange(customer)}
                            disabled={updatingId === customer.id}
                            className={`px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 ${
                              customer.is_active
                                ? 'bg-red-600 hover:bg-red-700'
                                : 'bg-green-600 hover:bg-green-700'
                            }`}
                          >
                            {updatingId === customer.id
                              ? 'Updating...'
                              : customer.is_active
                                ? 'Deactivate'
                                : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-sm text-slate-500 mt-4">
            Total customers: {customers.length}
          </p>
        </div>
      </main>
    </div>
  )
}

export default CustomerManagement
