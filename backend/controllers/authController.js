const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Customer = require('../models/Customer')

function profile(customer) {
  const { id, name, email, phone, role } = customer
  return { id, name, email, phone, role }
}

async function register(req, res) {
  const { name, email, password, phone } = req.body ?? {}
  if (typeof name !== 'string' || typeof email !== 'string'
    || typeof password !== 'string' || password.length < 8
    || Buffer.byteLength(password, 'utf8') > 72
    || (phone !== undefined && typeof phone !== 'string')) {
    return res.status(400).json({
      success: false,
      message: 'Enter a name, email, and password (at least 8 characters, at most 72 bytes).',
    })
  }

  const hash = await bcrypt.hash(password, 10)
  const customer = await Customer.create({ name, email, password: hash, phone, role: 'customer' })
  res.status(201).json({ success: true, data: profile(customer) })
}

async function login(req, res) {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Enter your email and password.' })
  }

  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password')
  if (!customer || Buffer.byteLength(password, 'utf8') > 72
    || !await bcrypt.compare(password, customer.password)) {
    return res.status(401).json({ success: false, message: 'Email or password is incorrect.' })
  }

  const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
  })
  res.json({ success: true, data: { customer: profile(customer), token } })
}

module.exports = { register, login }
