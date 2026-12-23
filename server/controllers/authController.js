const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const publicUser = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, showroom: u.showroom });

// Register new user
exports.register = async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { name, email, password, phone } = req.body;
  
  try {
    // Check if user already exists
    let user = await User.findOne({ email: String(email).trim().toLowerCase() });
    
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    // Create new user
    user = new User({
      name,
      email,
      password,
      phone,
      // Only buyer and dealer can self-register; admin can never be requested.
      role: req.body.role === 'dealer' ? 'dealer' : 'buyer'
    });
    
    await user.save();
    
    // Create JWT payload
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };
    
    // Generate JWT token
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
      (err, token) => {
        if (err) return res.status(500).json({ message: 'Unable to create session token.' });
        res.json({ token, user: publicUser(user) });
      }
    );
  } catch (error) {
    console.error('Error in register:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Login user
exports.login = async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { email, password } = req.body;
  
  try {
    // Find the user
    let user = await User.findOne({ email: String(email).trim().toLowerCase() });
    
    if (!user || user.isActive === false) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    
    // Check password
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    
    // Buyer and dealer sign-in pages only admit their own role (admins may use either).
    const portal = req.body.portal;
    if (portal && user.role !== 'admin' && portal !== user.role) {
      return res.status(403).json({ message: `This is a ${user.role} account. Please use the ${user.role === 'dealer' ? 'Dealer' : 'Buyer'} Login page.` });
    }
    
    // Create JWT payload
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };
    
    // Generate JWT token
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
      (err, token) => {
        if (err) return res.status(500).json({ message: 'Unable to create session token.' });
        res.json({ token, user: publicUser(user) });
      }
    );
  } catch (error) {
    console.error('Error in login:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get current user
exports.getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (error) {
    console.error('Error in getCurrentUser:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// The token travels in the URL fragment, which browsers never send to servers or Referer headers.
exports.socialLoginCallback = (req, res) => {
  const client = process.env.CLIENT_URL || 'http://localhost:5173';
  jwt.sign({ user: { id: req.user.id, role: req.user.role } }, process.env.JWT_SECRET, { expiresIn: '7d' }, (err, token) => {
    if (err) return res.redirect(`${client}/login?error=google`);
    res.redirect(`${client}/auth/callback#token=${encodeURIComponent(token)}&user=${encodeURIComponent(JSON.stringify(publicUser(req.user)))}`);
  });
};
