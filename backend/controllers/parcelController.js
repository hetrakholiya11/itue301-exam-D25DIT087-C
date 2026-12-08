const { randomUUID } = require('node:crypto')
const Customer = require('../models/Customer')
const Hub = require('../models/Hub')
const { Parcel, STATUS_FLOW } = require('../models/Parcel')
const calculateCharge = require('../services/parcelCharge')
const parcelEvents = require('../events/parcelEvents')

function nextDeliveryStatus(status) {
  const index = STATUS_FLOW.indexOf(status)
  return index >= 0 ? STATUS_FLOW[index + 1] ?? null : null
}

async function bookParcel(req, res) {
  const input = req.parcelInput
  const hub = await Hub.findById(input.originHubId).select('isOperational')
  if (!hub?.isOperational) {
    return res.status(400).json({ success: false, message: 'Choose an operational origin hub.' })
  }

  const customer = await Customer.findById(req.user.id).select('email')
  if (!customer) {
    return res.status(401).json({ success: false, message: 'Your account is unavailable. Sign in again.' })
  }

  const parcel = await Parcel.create({
    ...input,
    customerId: customer._id,
    trackingId: `SP-${randomUUID().replaceAll('-', '').toUpperCase()}`,
    charge: calculateCharge(input.weightKg, input.serviceType),
  })

  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email,
  })
  res.status(201).json({ success: true, data: parcel })
}

async function myParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city')
  res.json({ success: true, data: parcels })
}

async function findParcelByTrackingId(req, res) {
  const input = req.query.trackingId
  const trackingId = typeof input === 'string' ? input.trim().toUpperCase() : ''
  if (!/^[A-Z0-9-]{1,64}$/.test(trackingId)) {
    return res.status(400).json({ success: false, message: 'Enter a valid tracking ID from the waybill.' })
  }

  const parcel = await Parcel.findOne({ trackingId }).select('trackingId destinationCity status').lean()
  if (!parcel) return res.status(404).json({ success: false, message: 'No parcel matches that tracking ID.' })

  res.set('Cache-Control', 'no-store').json({
    success: true,
    data: { ...parcel, nextStatus: nextDeliveryStatus(parcel.status) },
  })
}

async function cancelParcel(req, res) {
  const parcel = await Parcel.findById(req.params.id).select('customerId status')
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' })
  if (String(parcel.customerId) !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Only the parcel owner can cancel it.' })
  }
  if (parcel.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only a booked parcel can be cancelled.' })
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, customerId: req.user.id, status: 'booked' },
    { $set: { status: 'cancelled' } },
    { new: true, runValidators: true },
  ).populate('originHubId', 'name city')

  if (!updated) {
    return res.status(400).json({ success: false, message: 'The parcel status changed before cancellation.' })
  }
  res.json({ success: true, data: updated })
}

async function advanceParcel(req, res) {
  const { status } = req.body ?? {}
  const parcel = await Parcel.findById(req.params.id).select('status')
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found.' })

  const nextStatus = nextDeliveryStatus(parcel.status)
  if (!nextStatus || status !== nextStatus) {
    return res.status(400).json({ success: false, message: 'Choose the next valid delivery status.' })
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: parcel.status },
    { $set: { status: nextStatus } },
    { returnDocument: 'after', runValidators: true },
  ).populate('originHubId', 'name city')

  if (!updated) {
    return res.status(400).json({ success: false, message: 'The parcel status changed before this update.' })
  }
  res.json({
    success: true,
    data: { ...updated.toObject(), nextStatus: nextDeliveryStatus(updated.status) },
  })
}

module.exports = { bookParcel, myParcels, findParcelByTrackingId, cancelParcel, advanceParcel }
