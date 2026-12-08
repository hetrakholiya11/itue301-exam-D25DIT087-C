import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { calculateCharge, formatCharge } from '../utils/parcelCharge'

export default function BookParcelPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [hubs, setHubs] = useState([])
  const [loadingHubs, setLoadingHubs] = useState(true)
  const [hubError, setHubError] = useState('')
  const [originHubId, setOriginHubId] = useState('')
  const [destinationCity, setDestinationCity] = useState('')
  const [weight, setWeight] = useState('')
  const [serviceType, setServiceType] = useState('standard')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/hubs', { signal: controller.signal })
      .then(setHubs)
      .catch(() => {
        if (!controller.signal.aborted) setHubError('Unable to load origin hubs. Please refresh and try again.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingHubs(false)
      })
    return () => controller.abort()
  }, [])

  const weightKg = Number(weight)
  const validWeight = weightKg >= 0.1 && weightKg <= 30
  const estimate = validWeight ? calculateCharge(weightKg, serviceType) : null
  const originHub = hubs.find(hub => hub._id === originHubId)
  const canBook = originHub?.isOperational && destinationCity.trim() && validWeight && !busy

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canBook) return
    setBusy(true)
    setError('')
    setReceipt(null)
    try {
      const body = { originHubId, destinationCity: destinationCity.trim(), weightKg, serviceType }
      setReceipt(await apiRequest('/parcels', { method: 'POST', token, body }))
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        navigate('/', { replace: true })
      } else {
        setError(requestError.message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page-shell">
      <div className="page-heading">
        <h1>Book a parcel</h1>
        <p>Choose a dispatch hub and service to prepare your shipment.</p>
      </div>
      <div className="booking-layout">
        <form className="paper-panel form-stack" onSubmit={handleSubmit}>
          <label>
            Origin hub
            <select required value={originHubId} onChange={event => setOriginHubId(event.target.value)} disabled={loadingHubs || busy}>
              <option value="">{loadingHubs ? 'Loading hubs…' : 'Select a hub'}</option>
              {hubs.map(hub => (
                <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                  {hub.name} · {hub.city}{hub.isOperational ? '' : ' (closed)'}
                </option>
              ))}
            </select>
          </label>
          {hubError && <p className="notice notice-error" role="alert">{hubError}</p>}
          <label>
            Destination city
            <input required value={destinationCity} onChange={event => setDestinationCity(event.target.value)} maxLength={120} disabled={busy} />
          </label>
          <label>
            Weight (kg)
            <input required type="number" min="0.1" max="30" step="any" inputMode="decimal" value={weight} onChange={event => setWeight(event.target.value)} disabled={busy} />
            <span className="field-help">0.1–30 kg per parcel</span>
          </label>
          <fieldset className="service-options" disabled={busy}>
            <legend>Service</legend>
            <label><input type="radio" name="service" value="standard" checked={serviceType === 'standard'} onChange={event => setServiceType(event.target.value)} /> Standard</label>
            <label><input type="radio" name="service" value="express" checked={serviceType === 'express'} onChange={event => setServiceType(event.target.value)} /> Express</label>
          </fieldset>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={!canBook}>{busy ? 'Booking…' : 'Confirm booking'}</button>
        </form>
        <div className="waybill">
          <h2>Waybill preview</h2>
          <dl className="waybill-stops">
            <div><dt>Origin</dt><dd>{originHub?.city ?? 'Select a hub'}</dd></div>
            <div><dt>Destination</dt><dd>{destinationCity.trim() || 'Enter a city'}</dd></div>
          </dl>
          <div className="waybill-rate" aria-live="polite">
            <span>Estimated charge:</span>
            <strong>{estimate === null ? '₹ —' : formatCharge(estimate)}</strong>
          </div>
          <p className="field-help">₹50 base + ₹20 per kg. Express is 1.5× the standard rate.</p>
        </div>
      </div>
      {receipt && (
        <div className="receipt" role="status">
          <div>
            <strong>Parcel booked · {formatCharge(receipt.charge)}</strong>
            <div className="tracking-code">{receipt.trackingId}</div>
          </div>
          <Link className="secondary-button" to="/my-parcels">View my parcels</Link>
        </div>
      )}
    </section>
  )
}
