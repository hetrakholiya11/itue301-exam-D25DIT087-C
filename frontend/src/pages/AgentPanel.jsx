import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api/client'
import { ParcelStatus, statusLabels } from '../components/ParcelCard'
import { useAuth } from '../context/AuthContext'

export default function AgentPanel() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [hubs, setHubs] = useState([])
  const [loading, setLoading] = useState(true)
  const [hubError, setHubError] = useState('')
  const [togglingHub, setTogglingHub] = useState('')
  const [parcel, setParcel] = useState(null)
  const [parcelAction, setParcelAction] = useState(null)
  const [statusNote, setStatusNote] = useState('')
  const [statusError, setStatusError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/hubs', { signal: controller.signal })
      .then(setHubs)
      .catch(() => {
        if (!controller.signal.aborted) setHubError('Unable to load hub operations.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  function handleError(error, showError) {
    if (error.status === 401) {
      logout()
      navigate('/', { replace: true })
    } else {
      showError(error.message)
    }
  }

  async function toggleHub(id) {
    setTogglingHub(id)
    setHubError('')
    try {
      const updated = await apiRequest(`/hubs/${id}`, { method: 'PATCH', token })
      setHubs(current => current.map(hub => hub._id === updated._id ? updated : hub))
    } catch (error) {
      handleError(error, setHubError)
    } finally {
      setTogglingHub('')
    }
  }

  function clearParcelResult() {
    setParcel(null)
    setStatusNote('')
    setStatusError('')
  }

  async function findParcel(event) {
    event.preventDefault()
    const trackingId = new FormData(event.currentTarget).get('trackingId').trim()
    clearParcelResult()
    if (!trackingId) {
      setStatusError('Enter the tracking ID from the waybill.')
      return
    }

    setParcelAction('search')
    try {
      const params = new URLSearchParams({ trackingId })
      setParcel(await apiRequest(`/parcels/lookup?${params}`, { token }))
    } catch (error) {
      handleError(error, setStatusError)
    } finally {
      setParcelAction(null)
    }
  }

  async function updateStatus() {
    if (!parcel?.nextStatus || parcelAction) return
    setStatusNote('')
    setStatusError('')
    setParcelAction('update')
    try {
      const updated = await apiRequest(`/parcels/${parcel._id}/status`, {
        method: 'PATCH', token, body: { status: parcel.nextStatus },
      })
      setParcel(updated)
      setStatusNote(`${updated.trackingId} moved to ${statusLabels[updated.status].toLowerCase()}.`)
    } catch (error) {
      if (error.status === 400 || error.status === 404) setParcel(null)
      handleError(error, setStatusError)
    } finally {
      setParcelAction(null)
    }
  }

  return (
    <section className="page-shell">
      <div className="page-heading">
        <h1>Agent panel</h1>
        <p>Advance shipments and manage hub availability.</p>
      </div>
      <div className="agent-layout">
        <section className="paper-panel form-stack" aria-labelledby="parcel-update-heading">
          <h2 id="parcel-update-heading">Parcel status update</h2>
          <form className="form-stack agent-search" onSubmit={findParcel}>
            <label>
              Tracking ID
              <input
                name="trackingId"
                type="search"
                placeholder="Enter the tracking ID from the waybill"
                required
                maxLength={64}
                autoComplete="off"
                spellCheck={false}
                disabled={Boolean(parcelAction)}
                onChange={clearParcelResult}
              />
            </label>
            <button className="primary-button" disabled={Boolean(parcelAction)}>
              {parcelAction === 'search' ? 'Searching…' : 'Find parcel'}
            </button>
          </form>
          {parcel && (
            <div className="agent-parcel">
              <div className="agent-parcel-heading">
                <div>
                  <span className="field-caption">Destination</span>
                  <h3>{parcel.destinationCity}</h3>
                </div>
                <ParcelStatus status={parcel.status} />
              </div>
              <p className="tracking-code">{parcel.trackingId}</p>
              {parcel.nextStatus ? (
                <button className="secondary-button" type="button" onClick={updateStatus} disabled={Boolean(parcelAction)}>
                  {parcelAction === 'update' ? 'Updating…' : `Move to ${statusLabels[parcel.nextStatus].toLowerCase()}`}
                </button>
              ) : (
                <p className="field-help">This parcel has reached its final status.</p>
              )}
            </div>
          )}
          {statusNote && <p className="notice" role="status">{statusNote}</p>}
          {statusError && <p className="notice notice-error" role="alert">{statusError}</p>}
        </section>
        <div className="paper-panel">
          <h2>Hub operations</h2>
          {loading && <p role="status">Loading hubs…</p>}
          {hubError && <p className="notice notice-error" role="alert">{hubError}</p>}
          {!loading && !hubError && hubs.length === 0 && <p>No hubs are configured.</p>}
          <ul className="hub-list">
            {hubs.map(hub => (
              <li key={hub._id}>
                <div><strong>{hub.name}</strong><span>{hub.isOperational ? 'Operational' : 'Closed'}</span></div>
                <button type="button" className="secondary-button" disabled={Boolean(togglingHub)} onClick={() => toggleHub(hub._id)} aria-label={`${hub.isOperational ? 'Close' : 'Open'} ${hub.name}`}>
                  {togglingHub === hub._id ? 'Updating…' : hub.isOperational ? 'Close hub' : 'Open hub'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
