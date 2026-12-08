function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(entry => entry.message)
    return res.status(400).json({ success: false, message: 'Validation failed.', errors })
  }

  if (error.code === 11000) {
    const message = error.keyPattern?.email
      ? 'This email address is already registered.'
      : 'A record with this identifier already exists.'
    return res.status(409).json({ success: false, message })
  }

  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'The supplied ID is invalid.' })
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Send valid JSON.' })
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'The request body is too large.' })
  }

  console.error('[API]', error.name, error.code ?? '')
  res.status(500).json({ success: false, message: 'The server could not complete the request.' })
}

module.exports = errorHandler
