const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const passport = require('passport');

const client = () => process.env.CLIENT_URL || 'http://localhost:5173';
const COOKIE = 'an_oauth';
const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());

router.get('/providers', (req, res) => res.json({ google: googleEnabled() }));

// Google auth. The chosen role is carried in a signed `state`, bound to this browser by a short-lived cookie (CSRF protection).
router.get('/google', (req, res, next) => {
  const role = req.query.role === 'dealer' ? 'dealer' : 'buyer';
  if (!googleEnabled()) return res.redirect(`${client()}/${role === 'dealer' ? 'dealer/' : ''}login?error=google_unconfigured`);
  const nonce = crypto.randomBytes(16).toString('hex');
  const state = jwt.sign({ role, nonce }, process.env.JWT_SECRET, { expiresIn: '10m' });
  res.cookie(COOKIE, nonce, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 10 * 60 * 1000, path: '/api/auth' });
  passport.authenticate('google', { scope: ['profile', 'email'], state, session: false })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  const fail = () => res.redirect(`${client()}/login?error=google`);
  if (!googleEnabled()) return fail();
  try {
    const state = jwt.verify(String(req.query.state || ''), process.env.JWT_SECRET);
    const nonce = (req.headers.cookie || '').split(';').map(c => c.trim()).find(c => c.startsWith(`${COOKIE}=`))?.split('=')[1];
    if (!nonce || nonce !== state.nonce) return fail();
    req.oauthRole = state.role;
  } catch { return fail(); }
  res.clearCookie(COOKIE, { path: '/api/auth' });
  passport.authenticate('google', { session: false }, (err, user) => {
    if (err || !user) return fail();
    req.user = user;
    return authController.socialLoginCallback(req, res);
  })(req, res, next);
});

router.post(
  '/register',
  [
    body('name').not().isEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('role').optional().isIn(['buyer', 'dealer']).withMessage('Role must be buyer or dealer'),
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').exists().withMessage('Password is required')
  ],
  authController.login
);

module.exports = router;
