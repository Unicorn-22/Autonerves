const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const passport = require('passport');

const client = () => process.env.CLIENT_URL || 'http://localhost:5173';
const COOKIE = 'an_oauth';

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 10 * 60 * 1000,
  path: '/api/auth',
});

const googleEnabled = () => Boolean(
  process.env.GOOGLE_CLIENT_ID?.trim() &&
  process.env.GOOGLE_CLIENT_SECRET?.trim() &&
  process.env.JWT_SECRET?.trim()
);

const fail = (res) =>
  res.redirect(`${client()}/login?error=google`);

router.get('/providers', (req, res) => {
  res.json({ google: googleEnabled() });
});

router.get('/google', (req, res, next) => {
  const role = req.query.role === 'dealer' ? 'dealer' : 'buyer';

  if (!googleEnabled()) {
    console.error('[Google OAuth] Required environment variables are missing.');
    return res.redirect(
      `${client()}/${role === 'dealer' ? 'dealer/' : ''}login?error=google_unconfigured`
    );
  }

  try {
    const nonce = crypto.randomBytes(16).toString('hex');

    const state = jwt.sign(
      { role, nonce },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    res.cookie(COOKIE, nonce, cookieOptions());

    passport.authenticate(
      'google',
      {
        scope: ['profile', 'email'],
        state,
        session: false,
      }
    )(req, res, (err) => {
      if (err) {
        console.error('[Google OAuth] Login initiation error:', err.message);
        return fail(res);
      }
      next();
    });
  } catch (err) {
    console.error('[Google OAuth] State creation error:', err.message);
    return fail(res);
  }
});

router.get('/google/callback', (req, res, next) => {
  if (!googleEnabled()) {
    console.error('[Google OAuth] Callback: configuration missing.');
    return fail(res);
  }

  try {
    const state = jwt.verify(
      String(req.query.state || ''),
      process.env.JWT_SECRET
    );

    const nonce = (req.headers.cookie || '')
      .split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${COOKIE}=`))
      ?.split('=')
      .slice(1)
      .join('=');

    if (!nonce || nonce !== state.nonce) {
      console.error('[Google OAuth] State or cookie validation failed.');
      return fail(res);
    }

    if (!['buyer', 'dealer'].includes(state.role)) {
      console.error('[Google OAuth] Invalid role in state.');
      return fail(res);
    }

    req.oauthRole = state.role;
  } catch (err) {
    console.error('[Google OAuth] State verification failed:', err.message);
    return fail(res);
  }

  res.clearCookie(COOKIE, {
    ...cookieOptions(),
    maxAge: undefined,
  });

  passport.authenticate(
    'google',
    { session: false },
    (err, user, info) => {
      if (err) {
        console.error('[Google OAuth] Passport error:', err.message);
        return fail(res);
      }

      if (!user) {
        console.error(
          '[Google OAuth] User authentication failed:',
          info?.message || 'No user returned'
        );
        return fail(res);
      }

      req.user = user;
      return authController.socialLoginCallback(req, res);
    }
  )(req, res, (err) => {
    if (err) {
      console.error('[Google OAuth] Callback middleware error:', err.message);
      return fail(res);
    }
    next();
  });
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
    body('password').exists().withMessage('Password is required'),
  ],
  authController.login
);

module.exports = router;
