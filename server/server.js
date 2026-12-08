const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = require("./app");
const { connectDB } = require("./config/db");

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log("Connected to MongoDB.");
  } catch (err) {
    console.warn(`MongoDB initial connection skipped/failed: ${err.message}`);
  }

  const server = app.listen(PORT, () => {
    console.log(`Bigri Batta API server listening on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer();
