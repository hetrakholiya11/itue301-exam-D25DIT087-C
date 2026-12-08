const jwt = require('jsonwebtoken')

function authGuard(req, res, next) {
  const [, token] = req.get('authorization')?.match(/^Bearer\s+(\S+)$/i) ?? []
  if (!token) {
    return res.status(401).json({ success: false, message: 'A Bearer token is required.' })
  }

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    return res.status(401).json({ success: false, message: 'Your session is invalid or expired.' })
  }

  if (typeof payload.id !== 'string' || !['customer', 'agent', 'admin'].includes(payload.role)) {
    return res.status(401).json({ success: false, message: 'Your session is invalid.' })
  }

  req.user = { id: payload.id, role: payload.role }
  next()
}

module.exports = authGuard
