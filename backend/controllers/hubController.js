const Hub = require('../models/Hub')
const { readHubs, invalidateHubs } = require('../services/hubCache')

async function listHubs(req, res) {
  const { hubs, cacheStatus } = await readHubs()
  res.set('X-Cache', cacheStatus).json({ success: true, data: hubs })
}

async function toggleHub(req, res) {
  const hub = await Hub.findByIdAndUpdate(req.params.id, [
    { $set: { isOperational: { $not: [{ $ifNull: ['$isOperational', true] }] } } },
  ], { new: true, updatePipeline: true })

  if (!hub) return res.status(404).json({ success: false, message: 'Hub not found.' })

  invalidateHubs()
  res.json({ success: true, data: hub })
}

module.exports = { listHubs, toggleHub }
