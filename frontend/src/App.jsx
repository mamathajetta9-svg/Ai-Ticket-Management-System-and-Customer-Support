
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/Login'
import CustomerDashboard from './pages/customerDashboard'
import AgentDashboard from './pages/AgentDashboard'
import AdminDashboard from './pages/AdminDashboard'
import CreateTicket from './pages/CreateTicket'
import MyTicketList from './pages/MyTicketList'
import FAQ from './pages/FAQ'
import AskFAQ from './pages/AskFAQ'
import Notifications from './pages/Notifications'
import Feedback from './pages/Feedback'
import CustomerManagement from './pages/CustomerManagement'
import AgentManagement from './pages/AgentManagement'
import AdminFeedback from './pages/AdminFeedback'

// Protect pages based on user login and role
function ProtectedRoute({ allowedRole, children }) {
  const token = localStorage.getItem('accessToken')
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  if (!token || !user) {
    return <Navigate to="/" replace />
  }

  if (user.role !== allowedRole) {
    return <Navigate to="/" replace />
  }

  return children
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login */}
        <Route path="/" element={<Login />} />

        {/* Customer Dashboard */}
        <Route
          path="/customer/dashboard"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <CustomerDashboard />
            </ProtectedRoute>
          }
        />

        {/* Customer Create Complaint */}
        <Route
          path="/customer/create-ticket"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <CreateTicket />
            </ProtectedRoute>
          }
        />

        {/* Customer My Tickets */}
        <Route
          path="/customer/my-tickets"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <MyTicketList />
            </ProtectedRoute>
          }
        />

        {/* Customer FAQs */}
        <Route
          path="/customer/faqs"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <FAQ />
            </ProtectedRoute>
          }
        />

        {/* Customer AI FAQ Assistant */}
        <Route
          path="/customer/ask-ai"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <AskFAQ />
            </ProtectedRoute>
          }
        />

        {/* Customer Notifications */}
        <Route
          path="/customer/notifications"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <Notifications />
            </ProtectedRoute>
          }
        />

        {/* Customer Feedback */}
        <Route
          path="/customer/feedback"
          element={
            <ProtectedRoute allowedRole="CUSTOMER">
              <Feedback />
            </ProtectedRoute>
          }
        />

        {/* Agent Dashboard */}
        <Route
          path="/agent/dashboard"
          element={
            <ProtectedRoute allowedRole="AGENT">
              <AgentDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin Dashboard */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRole="ADMIN">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin Customer Management */}
        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute allowedRole="ADMIN">
              <CustomerManagement />
            </ProtectedRoute>
          }
        />

                {/* Admin Agent Management */}
        <Route
          path="/admin/agents"
          element={
            <ProtectedRoute allowedRole="ADMIN">
              <AgentManagement />
            </ProtectedRoute>
          }
        />
        {/* Admin Feedback & Ratings */}
<Route
  path="/admin/feedback"
  element={
    <ProtectedRoute allowedRole="ADMIN">
      <AdminFeedback />
    </ProtectedRoute>
  }
/>

        {/* Invalid URLs */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
