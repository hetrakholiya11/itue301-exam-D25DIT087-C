const { Parcel, PARCEL_STATUSES } = require('../models/Parcel')
const { readHubs } = require('../services/hubCache')

async function getOverview(req, res) {
  const { status, trackingId = '' } = req.query
  if (status !== undefined && !PARCEL_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'Choose a valid parcel status.' })
  }
  if (typeof trackingId !== 'string' || !/^[a-z0-9-]{0,64}$/i.test(trackingId.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Tracking IDs can contain up to 64 letters, digits, and hyphens.',
    })
  }

  const filter = {}
  if (status !== undefined) filter.status = status
  const trackingSearch = trackingId.trim()
  if (trackingSearch) filter.trackingId = new RegExp(trackingSearch, 'i')

  const [groups, parcels, { hubs }] = await Promise.all([
    Parcel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Parcel.find(filter)
      .select('trackingId destinationCity status originHubId')
      .sort({ createdAt: -1, _id: -1 })
      .limit(15)
      .populate('originHubId', 'name city')
      .lean(),
    readHubs(),
  ])

  const counts = Object.fromEntries(PARCEL_STATUSES.map(value => [value, 0]))
  for (const { _id, count } of groups) {
    if (Object.hasOwn(counts, _id)) counts[_id] = count
  }

  res.set('Cache-Control', 'no-store').json({
    success: true,
    data: {
      counts,
      parcels,
      hubs: hubs.map(({ _id, name, city, isOperational }) => ({ _id, name, city, isOperational })),
    },
  })
}

module.exports = { getOverview }
