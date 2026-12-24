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
  showroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Showroom', default: null },
  isActive: { type: Boolean, default: true },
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
    default: Date.now
  }
}, {
  timestamps: true
});

// Hash password before saving


userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

  const user = this;
  
  if (!user.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false; // Google-only account
  return bcrypt.compare(String(candidatePassword), this.password);
};

module.exports = mongoose.model('User', userSchema);
