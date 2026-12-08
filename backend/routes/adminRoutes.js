const router = require('express').Router()
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')
const { getOverview } = require('../controllers/adminController')

router.get('/overview', authGuard, authorize('admin'), getOverview)

module.exports = router
