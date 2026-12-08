import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { token, role, homePath, login } = useAuth()
  const { state } = useLocation()
  const [registering, setRegistering] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (token) {
    const destination = role === 'customer' && state?.from === '/book' ? '/book' : homePath
    return <Navigate to={destination} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const fields = Object.fromEntries(new FormData(event.currentTarget))

    try {
      if (registering) await apiRequest('/auth/register', { method: 'POST', body: fields })
      const { email, password } = fields
      login(await apiRequest('/auth/login', { method: 'POST', body: { email, password } }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  function changeMode() {
    setRegistering(value => !value)
    setError('')
  }

  return (
    <section className="page-shell counter-layout">
      <div className="counter-cover">
        <div className="cover-title">
          <h1>Parcel<br />dispatch.</h1>
          <p>Book a courier shipment and follow it from the origin hub to delivery.</p>
        </div>
        <ol className="dispatch-line" aria-label="Parcel delivery stages">
          <li>Booked</li><li>In transit</li><li>Out for delivery</li><li>Delivered</li>
        </ol>
      </div>
      <div className="counter-form">
        <h2>{registering ? 'Create an account' : 'Sign in'}</h2>
        <form className="form-stack" onSubmit={handleSubmit}>
          {registering && <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>}
          <label>Email address<input type="email" name="email" autoComplete="email" required /></label>
          {registering && <label>Phone <span className="muted">(optional)</span><input name="phone" type="tel" autoComplete="tel" /></label>}
          <label>
            Password
            <input type="password" name="password" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={registering ? 8 : undefined} />
            {registering && <span className="field-help">Use at least 8 characters.</span>}
          </label>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={busy}>
            {busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <button className="text-button mode-button" type="button" onClick={changeMode} disabled={busy}>
          {registering ? 'Already registered? Sign in' : 'New to SwiftParcel? Create an account'}
        </button>
      </div>
    </section>
  )
}
