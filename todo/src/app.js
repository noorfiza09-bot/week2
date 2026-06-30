const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const taskRoutes = require("./routes/taskRoutes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

// ─── MIDDLEWARE ────────────────────────────────────────────────────────────────
app.use(cors());                        // Enable CORS for all origins
app.use(express.json());                // Parse JSON request bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies
app.use(morgan("dev"));                 // HTTP request logger

// ─── HEALTH CHECK ──────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "📝 To-Do List API is running",
    version: "1.0.0",
    endpoints: {
      tasks: "/api/tasks",
      stats: "/api/tasks/stats",
      docs: "See README.md for full documentation",
    },
  });
});

// ─── ROUTES ────────────────────────────────────────────────────────────────────
app.use("/api/tasks", taskRoutes);

// ─── ERROR HANDLING ────────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
