const NodeCache = require('node-cache')
const Hub = require('../models/Hub')

const cache = new NodeCache({ stdTTL: 60 })
const key = 'hubs:all'
let revision = 0

async function readHubs() {
  const cached = cache.get(key)
  if (cached !== undefined) return { hubs: cached, cacheStatus: 'HIT' }

  const readRevision = revision
  const hubs = await Hub.find().sort({ city: 1, name: 1 }).lean()
  // An earlier database read must not repopulate a cache invalidated during that read.
  if (revision === readRevision) cache.set(key, hubs)
  return { hubs, cacheStatus: 'MISS' }
}

function invalidateHubs() {
  revision += 1
  cache.del(key)
}

module.exports = { readHubs, invalidateHubs }
