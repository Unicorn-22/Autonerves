require("dotenv").config();
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");

// Google OAuth is optional. Local email/password authentication must work
// even when Google credentials have not been configured in server/.env.
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

if (googleClientId && googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL:
          process.env.GOOGLE_CALLBACK_URL ||
          "http://localhost:5000/api/auth/google/callback",
        passReqToCallback: true,
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email || profile.emails[0].verified === false) {
            return done(new Error("Google account did not provide a verified email address"));
          }

          // req.oauthRole was verified against the browser cookie by routes/authRoutes.js.
          const role = req.oauthRole === "dealer" ? "dealer" : "buyer";
          let user = await User.findOne({ email: email.toLowerCase() });
          if (user) {
  if (user.isActive === false) {
    return done(null, false);
  }

  if (user.role !== role && user.role !== 'admin') {
    return done(
      new Error(`This is a ${user.role} account. Please use the ${user.role} login page.`)
    );
  }

  if (!user.googleId) {
    user.googleId = profile.id;
    await user.save();
  }

  return done(null, user);
}

          user = await User.create({
            googleId: profile.id,
            name: profile.displayName,
            email,
            provider: "google",
            role,
          });
          return done(null, user);
        } catch (err) {
          console.error("Passport Google OAuth error:", err);
          return done(err, null);
        }
      }
    )
  );
} else {
  console.log(
    "Google OAuth disabled: set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable it."
  );
}

// Serialize user ID to session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Deserialize user from ID in session
passport.deserializeUser((id, done) => {
  User.findById(id)
    .then((user) => done(null, user))
    .catch((err) => done(err, null));
});
