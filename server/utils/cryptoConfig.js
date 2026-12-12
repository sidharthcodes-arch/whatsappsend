const crypto = require("crypto");
const { ApiError } = require("./asyncHandler");

function getEncryptionKeyBuffer() {
  const raw = String(process.env.CONFIG_ENCRYPTION_KEY || "").trim();
  if (!raw) {
    throw new ApiError(
      500,
      "CONFIG_ENCRYPTION_KEY is not configured in server environment.",
    );
  }
  if (/^[0-9a-f]{64}$/i.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  try {
    const b64 = Buffer.from(raw, "base64");
    if (b64.length === 32) return b64;
  } catch {
    // fall through to sha256 derivation
  }
  return crypto.createHash("sha256").update(raw).digest();
}

function encryptSecret(plaintext) {
  const clean = String(plaintext || "").trim();
  if (!clean) return "";
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(clean, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

function decryptSecret(payload) {
  const raw = String(payload || "").trim();
  if (!raw) return "";
  const parts = raw.split(":");
  if (parts.length !== 3) {
    throw new ApiError(500, "Corrupted encrypted credential payload.");
  }
  const key = getEncryptionKeyBuffer();
  const iv = Buffer.from(parts[0], "base64");
  const authTag = Buffer.from(parts[1], "base64");
  const ciphertext = Buffer.from(parts[2], "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

function maskSecret(plaintext) {
  const clean = String(plaintext || "").trim();
  if (!clean) return "";
  if (clean.length <= 4) return "••••";
  return `••••${clean.slice(-4)}`;
}

module.exports = {
  encryptSecret,
  decryptSecret,
  maskSecret,
};
