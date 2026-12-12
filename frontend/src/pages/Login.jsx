
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import {
  loginUser,
  googleLogin,
  getMyProfile,
} from '../services/authService'

function Login() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function completeLogin(data) {
    if (!data.access || !data.refresh) {
      throw new Error('Authentication response is incomplete.')
    }

    localStorage.setItem('accessToken', data.access)
    localStorage.setItem('refreshToken', data.refresh)

    const profile = await getMyProfile(data.access)

    if (!profile.is_active) {
      throw new Error('Your account is inactive.')
    }

    localStorage.setItem('user', JSON.stringify(profile))

    if (profile.role === 'CUSTOMER') {
      navigate('/customer/dashboard')
    } else if (profile.role === 'AGENT') {
      navigate('/agent/dashboard')
    } else if (profile.role === 'ADMIN') {
      navigate('/admin/dashboard')
    } else {
      throw new Error('Unknown user role.')
    }
  }

  function clearLoginData() {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
  }

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = await loginUser(username, password)
      await completeLogin(data)
    } catch (error) {
      clearLoginData()
      setError(error.message || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleSuccess(response) {
    setError('')
    setLoading(true)

    try {
      if (!response.credential) {
        throw new Error('Google did not provide an ID token.')
      }

      const data = await googleLogin(response.credential)
      await completeLogin(data)
    } catch (error) {
      clearLoginData()
      setError(error.message || 'Google sign-in failed.')
    } finally {
      setLoading(false)
    }
  }

  function handleGoogleError() {
    setError('Google sign-in was unsuccessful. Please try again.')
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-white text-2xl font-bold">
            AI
          </div>

          <h1 className="text-2xl font-bold text-slate-800">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Sign in to your support account
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Username or Email
            </label>

            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter your username or email"
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-sm text-slate-400">OR</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            theme="outline"
            size="large"
            text="continue_with"
            shape="rectangular"
            width="320"
          />
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          AI Ticket Management System
        </p>
      </div>
    </div>
  )
}

export default Login
