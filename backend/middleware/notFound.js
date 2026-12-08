function notFound(req, res) {
  res.status(404).json({ success: false, message: 'This API route does not exist.' })
}

module.exports = notFound
