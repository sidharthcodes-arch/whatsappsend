const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");

const { connectDB } = require("./config/db");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const authRoutes = require("./routes/auth.routes");
const workspaceRoutes = require("./routes/workspace.routes");
const campaignRoutes = require("./routes/campaign.routes");
const leadRoutes = require("./routes/lead.routes");
const templateRoutes = require("./routes/template.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const adminRoutes = require("./routes/admin.routes");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN
      ? process.env.CLIENT_ORIGIN.split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "8mb" }));

// Health check
app.get("/api/health", async (req, res) => {
  let dbConnected = false;
  let dbError = null;
  try {
    await connectDB();
    dbConnected = true;
  } catch (err) {
    dbError = err.message;
  }
  res.json({
    ok: true,
    service: "bigri-batta-api",
    dbConnected,
    dbError,
  });
});

// Ensure MongoDB connection before all protected/tenant API routes
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    return res.status(503).json({
      error: "Database unavailable",
      details: err.message,
    });
  }
});

// Mount MVC Routers
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/templates", templateRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/admin", adminRoutes);

// Serve built React frontend in production if present
const clientDistDir = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(path.join(clientDistDir, "index.html"))) {
  app.use(express.static(clientDistDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    return res.sendFile(path.join(clientDistDir, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.json({
      name: "Bigri Batta SaaS API",
      status: "running",
      health: "/api/health",
    });
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
