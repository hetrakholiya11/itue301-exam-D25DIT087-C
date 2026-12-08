const { setTimeout: delay } = require('node:timers/promises')
const parcelEvents = require('../events/parcelEvents')

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId} for ${destinationCity}`)
    if (!email) throw new Error('Booking customer is missing a notification address.')
    await delay(2000)
    console.log(`[NOTIFY] done ${new Date().toISOString()} ${trackingId}`)
  } catch (error) {
    console.error(`[NOTIFY] failed ${new Date().toISOString()} ${trackingId}: ${error.message}`)
  }
})
