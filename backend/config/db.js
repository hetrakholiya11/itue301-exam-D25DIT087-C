const mongoose = require('mongoose')
const path = require('node:path')

require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true })

function connectDatabase() {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in backend/.env.')
  return mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
}

module.exports = connectDatabase
