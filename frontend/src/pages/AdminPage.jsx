import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api/client'
import { ParcelStatus, statusLabels } from '../components/ParcelCard'
import { useAuth } from '../context/AuthContext'

export default function AdminPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [overview, setOverview] = useState(null)
  const [status, setStatus] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [trackingId, setTrackingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (trackingId) params.set('trackingId', trackingId)
    const query = params.size ? `?${params}` : ''

    setLoading(true)
    setError('')
    apiRequest(`/admin/overview${query}`, { token, signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setOverview(data)
      })
      .catch(requestError => {
        if (controller.signal.aborted) return
        if (requestError.status === 401) {
          logout()
          navigate('/', { replace: true })
        } else {
          setError(requestError.status === 400 ? requestError.message : 'Unable to load the operations overview. Please try again.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [token, logout, navigate, status, trackingId, retryCount])

  function searchParcels(event) {
    event.preventDefault()
    setTrackingId(searchInput.trim())
  }

  function clearFilters() {
    setSearchInput('')
    setTrackingId('')
    setStatus('')
  }

  const isFiltered = Boolean(status || trackingId)

  return (
    <section className="page-shell">
      <div className="page-heading">
        <h1>Operations overview</h1>
        <p>Monitor parcel activity and hub availability across SwiftParcel.</p>
      </div>
      <section className="admin-summary" aria-labelledby="admin-summary-title">
        <h2 id="admin-summary-title">All parcels by status</h2>
        {overview && (
          <dl className="admin-counts">
            {Object.entries(statusLabels).map(([value, label]) => (
              <div key={value}>
                <dt>{label}</dt>
                <dd>{overview.counts[value].toLocaleString('en-IN')}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      <div className="admin-layout">
        <section className="paper-panel admin-ledger" aria-labelledby="admin-parcels-title">
          <h2 id="admin-parcels-title">Recent shipments</h2>
          <p className="field-help">Up to 15 matching shipments, newest first.</p>
          <form className="admin-filters" onSubmit={searchParcels} aria-label="Filter shipments">
            <div>
              <label htmlFor="admin-tracking-search">Tracking ID</label>
              <input
                id="admin-tracking-search"
                type="search"
                placeholder="All or part of a tracking ID"
                maxLength={64}
                value={searchInput}
                onChange={event => setSearchInput(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="admin-status-filter">Status</label>
              <select id="admin-status-filter" value={status} onChange={event => setStatus(event.target.value)}>
                <option value="">All statuses</option>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <button className="primary-button">Search</button>
            {(isFiltered || searchInput) && (
              <button className="text-button admin-clear" type="button" onClick={clearFilters}>Clear filters</button>
            )}
          </form>
          {loading && <p className="notice" role="status">{overview ? 'Updating shipments…' : 'Loading operations overview…'}</p>}
          {error && (
            <div className="notice notice-error" role="alert">
              <p>{error}</p>
              <button className="text-button" onClick={() => setRetryCount(count => count + 1)}>Try again</button>
            </div>
          )}
          {!loading && !error && overview && (
            overview.parcels.length ? (
              <ul className="admin-parcels">
                {overview.parcels.map(parcel => (
                  <li key={parcel._id}>
                    <div>
                      <strong>{parcel.destinationCity}</strong>
                      <div className="tracking-code">{parcel.trackingId}</div>
                    </div>
                    <div>
                      <span className="field-caption">Origin hub</span>
                      <div>{parcel.originHubId?.name ?? 'Unavailable'}</div>
                    </div>
                    <ParcelStatus status={parcel.status} />
                  </li>
                ))}
              </ul>
            ) : <p className="notice">{isFiltered ? 'No shipments match these filters.' : 'No parcels have been booked yet.'}</p>
          )}
        </section>
        <section className="paper-panel" aria-labelledby="admin-hubs-title">
          <h2 id="admin-hubs-title">Hub availability</h2>
          {overview && (overview.hubs.length ? (
            <ul className="hub-list admin-hubs">
              {overview.hubs.map(hub => (
                <li key={hub._id}>
                  <div><strong>{hub.name}</strong><span>{hub.city}</span></div>
                  <p className={`status-pill ${hub.isOperational ? 'status-green' : 'status-grey'}`}>
                    {hub.isOperational ? 'Operational' : 'Closed'}
                  </p>
                </li>
              ))}
            </ul>
          ) : <p className="field-help">No hubs have been configured.</p>)}
        </section>
      </div>
    </section>
  )
}
