const router = require('express').Router()
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')
const { listHubs, toggleHub } = require('../controllers/hubController')

router.get('/', listHubs)
router.patch('/:id', authGuard, authorize('agent'), toggleHub)

module.exports = router
