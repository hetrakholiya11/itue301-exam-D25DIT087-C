const { isObjectIdOrHexString } = require('mongoose')
const { SERVICE_TYPES } = require('../models/Parcel')

function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType = 'standard', originHubId } = req.body ?? {}
  const errors = []
  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('Enter a destination city.')
  }
  if (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 30) {
    errors.push('Weight must be a number from 0.1 to 30 kg.')
  }
  if (!SERVICE_TYPES.includes(serviceType)) errors.push('Choose standard or express service.')
  if (!isObjectIdOrHexString(originHubId)) errors.push('Choose a valid origin hub.')

  if (errors.length) {
    return res.status(400).json({ success: false, message: 'Check the parcel fields.', errors })
  }

  req.parcelInput = { destinationCity: destinationCity.trim(), weightKg, serviceType, originHubId }
  next()
}

module.exports = validateParcel
