const mongoose = require('mongoose')
const connectDatabase = require('../config/db')
const Hub = require('../models/Hub')

const hubs = [
  { name: 'Anand Dispatch', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Vadodara Central', city: 'Vadodara', pincode: '390001', isOperational: true },
  { name: 'Surat Sorting Office', city: 'Surat', pincode: '395003', isOperational: false },
]

async function seedHubs() {
  try {
    await connectDatabase()
    for (const hub of hubs) {
      await Hub.updateOne(
        { name: hub.name, pincode: hub.pincode },
        { $setOnInsert: hub },
        { upsert: true, runValidators: true },
      )
    }
    console.log('Verified three SwiftParcel hubs. Existing hub states were preserved.')
  } catch (error) {
    console.error('Could not seed hubs:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

seedHubs()
