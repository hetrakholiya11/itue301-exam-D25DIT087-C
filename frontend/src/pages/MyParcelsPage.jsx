import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../api/client'
import ParcelCard, { statusLabels } from '../components/ParcelCard'
import { useAuth } from '../context/AuthContext'

export default function MyParcelsPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [parcels, setParcels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [retryCount, setRetryCount] = useState(0)
  const [cancelError, setCancelError] = useState('')
  const [cancelling, setCancelling] = useState([])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    apiRequest('/parcels/my', { token, signal: controller.signal })
      .then(setParcels)
      .catch(requestError => {
        if (controller.signal.aborted) return
        if (requestError.status === 401) {
          logout()
          navigate('/', { replace: true })
        } else {
          setError('Unable to load your parcels. Please try again.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [token, logout, navigate, retryCount])

  const visibleParcels = filter === 'all' ? parcels : parcels.filter(parcel => parcel.status === filter)

  async function cancelParcel(trackingId) {
    const parcel = parcels.find(item => item.trackingId === trackingId)
    if (!parcel || cancelling.includes(trackingId)) return
    setCancelling(current => [...current, trackingId])
    setCancelError('')

    try {
      const updated = await apiRequest(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token })
      setParcels(current => current.map(item => item._id === updated._id ? updated : item))
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        navigate('/', { replace: true })
      } else {
        setCancelError(requestError.message)
      }
    } finally {
      setCancelling(current => current.filter(id => id !== trackingId))
    }
  }

  return (
    <section className="page-shell">
      <div className="page-heading page-heading-actions">
        <div><h1>My parcels</h1><p>Track your shipments and manage your bookings.</p></div>
        <Link className="primary-button" to="/book">Book a parcel</Link>
      </div>
      <div className="ledger-toolbar">
        <p aria-live="polite">{loading || error ? 'Shipments' : `${visibleParcels.length} of ${parcels.length} shipments`}</p>
        <div className="status-filter">
          <label htmlFor="parcel-status-filter">Status</label>
          <select id="parcel-status-filter" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">All</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      {loading && <p className="notice" role="status">Loading your parcels…</p>}
      {error && (
        <div className="notice notice-error" role="alert">
          <p>{error}</p>
          <button className="text-button" onClick={() => setRetryCount(count => count + 1)}>Try again</button>
        </div>
      )}
      {cancelError && <p className="notice notice-error" role="alert">{cancelError}</p>}
      {!loading && !error && (
        visibleParcels.length > 0 ? (
          <div className="parcel-list">
            {visibleParcels.map(parcel => (
              <ParcelCard key={parcel._id} {...parcel} onCancel={cancelParcel} cancelling={cancelling.includes(parcel.trackingId)} />
            ))}
          </div>
        ) : (
          <p className="notice">{filter === 'all' ? 'Your booked parcels will appear here.' : 'No shipments match this status.'}</p>
        )
      )}
    </section>
  )
}
