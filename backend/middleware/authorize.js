function authorize(...roles) {
  return function requireRole(req, res, next) {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Your role cannot perform this action.' })
    }
    next()
  }
}

module.exports = authorize
