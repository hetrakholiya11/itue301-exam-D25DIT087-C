function calculateCharge(weightKg, serviceType) {
  const baseCharge = 50 + 20 * weightKg
  return Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
}

module.exports = calculateCharge
