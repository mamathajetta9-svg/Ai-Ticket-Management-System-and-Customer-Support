
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_ENDPOINTS } from '../services/api'

function Notifications() {
  const navigate = useNavigate()

  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const token = localStorage.getItem('accessToken')

        const response = await fetch(
          `${API_ENDPOINTS.notifications}/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'Unable to load notifications.')
        }

        setNotifications(Array.isArray(data) ? data : data.results || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchNotifications()
  }, [])

  async function markAsRead(notificationId) {
    try {
      const token = localStorage.getItem('accessToken')

      const response = await fetch(
        `${API_ENDPOINTS.notifications}/${notificationId}/read/`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to mark notification as read.')
      }

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      )
    } catch (err) {
      setError(err.message)
    }
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length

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
            Notifications
          </h1>

          <p className="mt-2 text-slate-500">
            Stay updated about your support tickets.
          </p>

          <p className="mt-3 font-medium text-blue-600">
            {unreadCount} unread notification(s)
          </p>
        </div>

        {loading && (
          <p className="text-slate-600">Loading notifications...</p>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && notifications.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-800">
              No Notifications Yet
            </h2>

            <p className="mt-2 text-slate-500">
              You'll see ticket updates here.
            </p>
          </div>
        )}

        {!loading && notifications.length > 0 && (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`rounded-xl p-6 shadow-sm ${
                  notification.is_read
                    ? 'bg-white'
                    : 'border-l-4 border-blue-500 bg-blue-50'
                }`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <h2 className="font-semibold text-slate-800">
                      {notification.notification_type.replaceAll('_', ' ')}
                    </h2>

                    <p className="mt-2 text-slate-600">
                      {notification.message}
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      Ticket: {notification.ticket_number || 'Unavailable'}
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      {new Date(notification.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <span
                      className={`rounded-full px-3 py-1 text-sm font-medium ${
                        notification.is_read
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {notification.is_read ? 'Read' : 'Unread'}
                    </span>

                    {!notification.is_read && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="text-sm font-medium text-blue-600 hover:text-blue-800"
                      >
                        Mark as Read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

export default Notifications
