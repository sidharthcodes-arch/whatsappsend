const mongoose = require("mongoose");

let cached = global.__bigriBattaMongo;
if (!cached) {
  cached = global.__bigriBattaMongo = { conn: null, promise: null };
}

/**
 * Connects to MongoDB using a cached connection pool so both long-running
 * servers (Render/local) and serverless handlers (Vercel) reuse connections.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not configured.");
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = { connectDB };
