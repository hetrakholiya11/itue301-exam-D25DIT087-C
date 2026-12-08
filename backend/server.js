const express = require('express')
const cors = require('cors')
const connectDatabase = require('./config/db')
const Customer = require('./models/Customer')
const { Parcel } = require('./models/Parcel')
const requestLogger = require('./middleware/requestLogger')
const notFound = require('./middleware/notFound')
const errorHandler = require('./middleware/errorHandler')
const authRoutes = require('./routes/authRoutes')
const hubRoutes = require('./routes/hubRoutes')
const parcelRoutes = require('./routes/parcelRoutes')
const adminRoutes = require('./routes/adminRoutes')

require('./listeners/notificationListener')

const app = express()
app.use(requestLogger)
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || ['http://localhost:5173', 'http://localhost:4173'],
  exposedHeaders: ['X-Cache'],
}))
app.use(express.json({ limit: '32kb' }))
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/hubs', hubRoutes)
app.use('/api/v1/parcels', parcelRoutes)
app.use('/api/v1/admin', adminRoutes)
app.use(notFound)
app.use(errorHandler)

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace_with_a_random_secret') {
    throw new Error('Set JWT_SECRET to a random secret in backend/.env.')
  }

  await connectDatabase()
  await Promise.all([Customer.init(), Parcel.init()])
  const port = process.env.PORT || 3000
  const server = app.listen(port, '127.0.0.1')
  server.on('listening', () => console.log(`SwiftParcel API listening on port ${port}`))
  server.on('error', error => {
    console.error('Could not start the HTTP server:', error.code ?? error.name)
    process.exit(1)
  })
}

start().catch(error => {
  console.error('Startup failed:', error.message)
  process.exit(1)
})
