const { model, Schema } = require('mongoose')

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered']
const PARCEL_STATUSES = [...STATUS_FLOW, 'cancelled']
const SERVICE_TYPES = ['standard', 'express']

const parcelSchema = new Schema({
  trackingId: { type: String, required: true, unique: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  originHubId: { type: Schema.Types.ObjectId, ref: 'Hub', required: true },
  destinationCity: { type: String, required: true, trim: true },
  weightKg: { type: Number, required: true, min: 0.1, max: 30 },
  serviceType: { type: String, enum: SERVICE_TYPES, default: 'standard' },
  charge: { type: Number, required: true, min: 0 },
  status: { type: String, enum: PARCEL_STATUSES, default: 'booked' },
}, { timestamps: true, collection: 'Parcel' })

parcelSchema.index({ customerId: 1, createdAt: -1 })
parcelSchema.index({ createdAt: -1, _id: -1 })

module.exports = { Parcel: model('Parcel', parcelSchema), STATUS_FLOW, PARCEL_STATUSES, SERVICE_TYPES }
