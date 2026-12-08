import { formatCharge } from '../utils/parcelCharge'

const statusColors = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
}

export const statusLabels = {
  booked: 'Booked',
  'in-transit': 'In transit',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export function ParcelStatus({ status }) {
  return <span className={`status-pill status-${statusColors[status] ?? 'grey'}`}>{statusLabels[status] ?? status}</span>
}

export default function ParcelCard({
  trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel, cancelling,
}) {
  return (
    <article className="parcel-slip">
      <div className="parcel-destination">
        <span className="field-caption">Destination</span>
        <h2>{destinationCity}</h2>
        <span className="tracking-code">{trackingId}</span>
      </div>
      <dl className="parcel-details">
        <div><dt>Weight</dt><dd>{weightKg} kg</dd></div>
        <div>
          <dt>Service</dt>
          <dd>{serviceType === 'express' ? <span className="express-tag">EXPRESS</span> : 'Standard'}</dd>
        </div>
        <div><dt>Charge</dt><dd>{formatCharge(charge)}</dd></div>
      </dl>
      <div className="parcel-actions">
        <ParcelStatus status={status} />
        {status === 'booked' && (
          <button className="text-button cancel-button" disabled={cancelling} onClick={() => onCancel(trackingId)}>
            {cancelling ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  )
}
