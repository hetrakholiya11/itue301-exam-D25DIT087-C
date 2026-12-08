const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function calculateCharge(weightKg, serviceType) {
  const baseCharge = 50 + 20 * weightKg
  return Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
}

export function formatCharge(charge) {
  return currency.format(charge)
}
