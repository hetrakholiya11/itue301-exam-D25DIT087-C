const router = require('express').Router()
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')
const validateParcel = require('../middleware/validateParcel')
const {
  bookParcel, myParcels, findParcelByTrackingId, cancelParcel, advanceParcel,
} = require('../controllers/parcelController')

router.post('/', authGuard, authorize('customer'), validateParcel, bookParcel)
router.get('/my', authGuard, authorize('customer'), myParcels)
router.get('/lookup', authGuard, authorize('agent'), findParcelByTrackingId)
router.patch('/:id/cancel', authGuard, cancelParcel)
router.patch('/:id/status', authGuard, authorize('agent'), advanceParcel)

module.exports = router
