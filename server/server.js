
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const morgan = require("morgan");
const helmet = require("helmet");
const path = require("path");
const connectDB = require("./config/db");
const passport = require("passport");
const session = require("express-session");

// Load environment variables
dotenv.config({ path: path.join(__dirname, ".env") });

// Validate required environment variables
if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set.");
  process.exit(1);
}

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

// Passport configuration
require("./config/passport");

// Initialize Express
const app = express();

// Middleware
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// CORS configuration
const allowedOrigins = (
  process.env.CORS_ORIGIN || "http://localhost:5173"
)
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes("*") ||
        allowedOrigins.includes(origin)
      ) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS"));
    },
  })
);

// Security
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// Logging
app.use(morgan("dev"));

// Session configuration
if (process.env.SESSION_SECRET) {
  app.use(
    session({
      secret: process.env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
    })
  );
}

app.use(passport.initialize());

if (process.env.SESSION_SECRET) {
  app.use(passport.session());
}

// Root route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AUTONERVES Backend is Running",
    status: "OK",
  });
});

// Health check route
app.get("/api/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "AUTONERVES Backend and MongoDB are healthy"
      : "MongoDB is not connected",
    server: "running",
    database: databaseConnected ? "connected" : "disconnected",
  });
});

// Existing API routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/vehicles", require("./routes/vehicleRoutes"));
app.use("/api/showrooms", require("./routes/showroomRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/activity", require("./routes/activityRoutes"));
app.use("/api/enquiries", require("./routes/enquiryRoutes"));
app.use("/api/favourites", require("./routes/favouriteRoutes"));
app.use("/api/comparisons", require("./routes/comparisonRoutes"));
app.use("/api/ai", require("./routes/aiRoutes"));

// Serve uploaded files
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
    path: req.originalUrl,
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  const status =
    err.status || (err.name === "MulterError" ? 400 : 500);

  if (status >= 500) {
    console.error("Server error:", err.message);
  }

  res.status(status).json({
    success: false,
    message: err.message || "Something went wrong!",
  });
});

// Start server only after MongoDB connects
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    console.log("MongoDB connection established.");

    // Create showroom geospatial index
    try {
      await require("./models/Showroom").createIndexes();
      console.log("Showroom indexes verified.");
    } catch (err) {
      console.error(
        "Could not create showroom indexes:",
        err.message
      );
    }

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`AUTONERVES server running on port ${PORT}`);
      console.log("Server is ready to accept requests.");
    });
  } catch (error) {
    console.error(
      "AUTONERVES startup failed:",
      error.message
    );
    process.exit(1);
  }
}

startServer();
