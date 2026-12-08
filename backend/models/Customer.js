const { model, Schema } = require('mongoose')

const customerSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
  },
  password: { type: String, required: true, select: false },
  phone: { type: String, trim: true },
  role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' },
}, { timestamps: true, collection: 'Customer' })

module.exports = model('Customer', customerSchema)
