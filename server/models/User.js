
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
  },
  role: {
    type: String,
    enum: ['buyer', 'dealer', 'admin'],
    default: 'buyer',
  },
  showroom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Showroom',
    default: null,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  phone: {
    type: String,
  },
  googleId: {
    type: String,
  },
  provider: {
    type: String,
    default: 'email',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  if (!this.password) {
    throw new Error('Password is required for password-based accounts');
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;

  return bcrypt.compare(
    String(candidatePassword),
    this.password
  );
};

module.exports = mongoose.model('User', userSchema);
